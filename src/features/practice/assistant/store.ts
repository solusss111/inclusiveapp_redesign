import * as api from './api';
import { createRecognition } from './recognition';
import { createTtsClient } from '../audio/ttsClient';
import type { AudioWindow } from '../audio/types';
import { getPracticeLocale } from '../runtime/bridge';
export const practiceWords = [
  { word: 'Раушан', hint: "'Р' дыбысы", lang: 'kk-KZ' }, { word: 'Шаш', hint: "'Ш' дыбысы", lang: 'kk-KZ' },
  { word: 'Құлын', hint: "Қатаң 'Қ'", lang: 'kk-KZ' }, { word: 'Ғарыш', hint: "Ұяң 'Ғ'", lang: 'kk-KZ' },
  { word: 'Өлең', hint: "Жіңішке 'Ө'", lang: 'kk-KZ' }, { word: 'Ракета', hint: "Звук 'Р'", lang: 'ru-RU' }, { word: 'Шишка', hint: "Звук 'Ш'", lang: 'ru-RU' },
];
const system: api.ChatMessage = { role: 'system', content: 'You are a friendly and professional AI Speech Therapist assistant for an inclusive app for kids with hearing and speech impairments. Speak in Kazakh or Russian depending on the language the user uses. Keep answers brief (max 3 sentences), encouraging, and helpful. Use simple words.' };
export function createAssistantStore(app = window as AudioWindow) {
  let state = { panel: '' as '' | 'chat' | 'contact' | 'speech', messages: [] as api.ChatMessage[], draft: '', busy: false, status: '', voice: false,
    listening: false, rate: 1, volume: 1, lastReply: '', word: 0, spoken: '', evaluation: null as { score: number; feedback: string } | null,
    contactDraft: '', contactBusy: false, contactMessages: [] as api.ContactMessage[], contactKey: '', contactError: false };
  const listeners = new Set<() => void>(), recognition = createRecognition(), tts = createTtsClient(app);
  let request: AbortController | undefined, contactRequest: AbortController | undefined, polling: number | undefined, generation = 0;
  const update = (patch: Partial<typeof state>) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
  const text = (kk: string, ru: string) => getPracticeLocale() === 'ru' ? ru : kk;
  const stopRecognition = () => { recognition.stop(); update({ listening: false }); };
  const clearPendingReply = () => { generation++; request?.abort(); request = undefined; update({ busy: false }); };
  const stop = () => { clearPendingReply(); stopRecognition(); tts.stop(); };
  const stopContact = () => { contactRequest?.abort(); contactRequest = undefined; clearTimeout(polling); update({ contactBusy: false }); };
  async function poll() {
    if (state.panel !== 'contact') return;
    const controller = new AbortController(); contactRequest = controller;
    try { const response = await api.loadContact(controller.signal); if (!controller.signal.aborted && response) update({ contactMessages: response.messages, contactKey: response.key, contactError: false }); }
    catch { if (!controller.signal.aborted) update({ contactError: true }); }
    finally { if (!controller.signal.aborted && state.panel === 'contact') polling = app.setTimeout(() => void poll(), 5000); }
  }
  async function speak(value: string, lang = /[әғқңөұүі]/i.test(value) ? 'kk-KZ' : getPracticeLocale() === 'ru' ? 'ru-RU' : 'kk-KZ') {
    const token = generation;
    const result = await tts.speakText(value, lang, { provider: 'yandex', playbackRate: state.rate, volume: state.volume, exactMatch: true });
    if (token === generation && result.ok === false && result.reason !== 'cancelled') update({ status: text('Дыбыс қолжетімсіз. Қайта көріңіз.', 'Озвучка недоступна. Попробуйте ещё раз.') });
    return result;
  }
  async function send(provided = state.draft) {
    const value = provided.trim(); if (!value || state.busy || state.panel !== 'chat') return;
    stop(); const token = generation, controller = new AbortController(); request = controller;
    const messages = [...state.messages, { role: 'user' as const, content: value }];
    update({ messages, draft: '', busy: true, status: '' });
    try {
      const reply = await api.chat([system, ...messages], controller.signal);
      if (token !== generation) return;
      update({ messages: [...messages, { role: 'assistant', content: reply }], lastReply: reply, busy: false });
      if (state.voice) await speak(reply);
    } catch { if (token === generation) update({ busy: false, status: text('Байланыс қатесі. Қайталап көріңіз.', 'Ошибка связи. Попробуйте ещё раз.') }); }
  }
  return {
    getSnapshot: () => state,
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    open(panel: typeof state.panel) { stop(); stopContact(); update({ panel, status: '', evaluation: null }); if (panel === 'contact') void poll(); },
    close() { stop(); stopContact(); update({ panel: '' }); }, stop, clearPendingReply, stopRecognition, speak, send, ownsAudio: tts.ownsAudio,
    draft: (draft: string) => update({ draft }), contactDraft: (contactDraft: string) => update({ contactDraft }),
    toggleVoice() { update({ voice: !state.voice }); if (state.voice && state.lastReply) void speak(state.lastReply); else tts.stop(); },
    replay() { if (state.lastReply) void speak(state.lastReply); },
    rate(rate: number) { update({ rate }); }, volume(volume: number) { update({ volume }); },
    next() { stop(); update({ word: (state.word + 1) % practiceWords.length, spoken: '', evaluation: null, status: '' }); },
    retry() { stop(); update({ spoken: '', evaluation: null, status: '' }); },
    listen() {
      if (state.listening) { stopRecognition(); return; }
      stop(); const token = generation, speech = state.panel === 'speech', target = practiceWords[state.word];
      update({ listening: true, status: '', evaluation: null });
      recognition.start(speech ? target.lang : getPracticeLocale() === 'ru' ? 'ru-RU' : 'kk-KZ', (value, final) => {
        if (generation !== token) return;
        if (!speech) update({ draft: value });
        if (!final) return;
        stopRecognition();
        if (!speech) { void send(value); return; }
        update({ spoken: value, busy: true }); const controller = new AbortController(); request = controller;
        void api.evaluate(target.word, value, controller.signal).then(result => {
          if (token !== generation) return; update({ evaluation: result, busy: false }); void speak(result.feedback, target.lang);
        }).catch(() => { if (token === generation) update({ busy: false, status: text('Сөз бағаланбады. Қайталаңыз.', 'Слова не оценены. Повторите.') }); });
      }, () => update({ listening: false, status: text('Сөйлеуді тану қолжетімсіз. Микрофонды тексеріңіз.', 'Распознавание речи недоступно. Проверьте микрофон.') }), () => update({ listening: false }));
    },
    async sendContact() {
      const message = state.contactDraft.trim(); if (!message || state.contactBusy || state.panel !== 'contact') return;
      stopContact(); const controller = new AbortController(); contactRequest = controller;
      const key = state.contactKey || crypto.randomUUID(); update({ contactBusy: true, contactError: false });
      try {
        await api.sendContact(message, key, controller.signal); if (controller.signal.aborted) return;
        update({ contactBusy: false, contactDraft: '', contactKey: key, contactMessages: [...state.contactMessages, { id: crypto.randomUUID(), text: message, sender: 'user', createdAt: new Date().toISOString() }] });
      } catch { if (!controller.signal.aborted) update({ contactBusy: false, contactError: true }); }
      finally { if (!controller.signal.aborted) polling = app.setTimeout(() => void poll(), 5000); }
    },
    resetIdentity() { stop(); stopContact(); update({ panel: '', messages: [], lastReply: '', draft: '', contactDraft: '', contactKey: '', contactMessages: [], spoken: '', evaluation: null }); },
    dispose() { stop(); stopContact(); tts.dispose(); listeners.clear(); },
  };
}
export type AssistantStore = ReturnType<typeof createAssistantStore>;
