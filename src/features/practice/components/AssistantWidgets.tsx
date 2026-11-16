import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getPracticeLocale, subscribeToPracticeLocale } from '../runtime/bridge';
import { profileStore } from '../profile/profileRuntime';
import { practiceWords, type AssistantStore } from '../assistant/store';
import '../assistant/assistant.css';
export function AssistantWidgets({ store }: { store: AssistantStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot), locale = useSyncExternalStore(subscribeToPracticeLocale, getPracticeLocale);
  const profile = useSyncExternalStore(profileStore.subscribe, profileStore.getSnapshot), messages = useRef<HTMLDivElement>(null);
  const t = (kk: string, ru: string) => locale === 'ru' ? ru : kk;
  useEffect(() => { messages.current?.scrollTo(0, messages.current.scrollHeight); }, [state.messages]);
  useEffect(() => {
    if (!state.panel) return;
    const previous = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement : document.getElementById(state.panel === 'speech' ? 'aiSpeechToggle' : 'aiChatToggle');
    const panel = document.getElementById(state.panel === 'chat' ? 'aiChatWindow' : state.panel === 'contact' ? 'aiContactWindow' : 'aiSpeechWindow');
    panel?.querySelector<HTMLElement>('textarea, button')?.focus();
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') store.close(); };
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('keydown', escape); if (previous?.isConnected) previous.focus(); };
  }, [state.panel, store]);
  const word = practiceWords[state.word], close = <button type="button" className="ai-close-btn" aria-label={t('Жабу', 'Закрыть')} onClick={store.close}>✖</button>;
  return <div data-react-owned="true" data-i18n-managed="true" data-card-audio="true">
    {profile.aiWidgets.chat && <button type="button" id="aiChatToggle" className="ai-floating-btn ai-chat-btn" aria-label={t('ЖИ көмекші', 'ИИ-помощник')} style={state.panel === 'chat' || state.panel === 'contact' ? { display: 'none' } : undefined} onClick={() => store.open('chat')}>✨</button>}
    {profile.aiWidgets.speech && <button type="button" id="aiSpeechToggle" className="ai-floating-btn ai-speech-btn" aria-label={t('Сөзді салыстыру', 'Сравнение слов')} style={state.panel === 'speech' ? { display: 'none' } : undefined} onClick={() => store.open('speech')}>🎤</button>}
    <section id="aiChatWindow" className={`ai-chat-window${state.panel === 'chat' ? '' : ' hidden'}`} role="dialog" aria-label={t('ЖИ-Логопед', 'ИИ-Логопед')}>
      <header className="ai-chat-header"><div className="ai-chat-header-info"><h3>{t('ЖИ-Логопед', 'ИИ-Логопед')}</h3><p>{t('Сіздің ақылды көмекшіңіз', 'Ваш помощник')}</p></div>
        <div className="ai-chat-header-actions"><button type="button" id="aiChatContactToggle" className="ai-chat-icon-btn" aria-label={t('Әкімшімен чат', 'Чат с администратором')} title={t('Контакт', 'Контакт')} onClick={() => store.open('contact')}>✉</button>
          <button type="button" id="aiChatSpeechToggle" className="ai-chat-icon-btn" aria-pressed={state.voice} onClick={store.toggleVoice}>🔊</button><span id="aiChatClose">{close}</span></div></header>
      <div id="aiChatMessages" className="ai-chat-messages" ref={messages} aria-live="polite">{state.messages.map((message, i) => <div key={i} className={`ai-message ai-message-${message.role}`}><div>{message.content}</div>
        {message.role === 'assistant' && <button className="ai-message-audio-btn" aria-label={t('Тыңдау', 'Прослушать')} onClick={() => void store.speak(message.content)}>🔊</button>}</div>)}
        {state.busy && <div className="ai-message ai-message-assistant" role="status">{t('Күте тұрыңыз…', 'Подождите…')}</div>}</div>
      <div id="aiChatStatus" className="ai-chat-status" role="status">{state.listening ? t('Тыңдап тұрмын…', 'Слушаю…') : state.status}</div>
      <div className="ai-chat-voice-bar"><button id="aiChatEnableVoice" className="ai-chat-voice-toggle" aria-pressed={state.voice} onClick={store.toggleVoice}>{state.voice ? t('🔊 Дауысты өшіру', '🔊 Выключить голос') : t('🔈 Дауысты қосу', '🔈 Включить голос')}</button>
        <button id="aiChatReplay" className="ai-chat-voice-secondary" disabled={!state.lastReply} onClick={store.replay}>{t('↻ Қайталау', '↻ Повторить')}</button></div>
      <div className="ai-chat-voice-settings"><label className="ai-chat-voice-setting">{t('Жылдамдық', 'Скорость')}<input id="aiChatVoiceRate" type="range" min="0.85" max="1.15" step="0.05" value={state.rate} onChange={e => store.rate(Number(e.target.value))} /></label>
        <label className="ai-chat-voice-setting">{t('Дыбыс', 'Громкость')}<input id="aiChatVoiceVolume" type="range" min="0" max="1" step="0.05" value={state.volume} onChange={e => store.volume(Number(e.target.value))} /></label></div>
      <form className="ai-chat-input-area" onSubmit={e => { e.preventDefault(); void store.send(); }}><textarea id="aiChatInput" rows={1} value={state.draft} aria-label={t('Хабарлама', 'Сообщение')} placeholder={t('Хабарлама…', 'Сообщение…')} onChange={e => store.draft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void store.send(); } }} />
        <button type="button" id="aiChatMic" className={`ai-chat-mic-btn${state.listening ? ' listening' : ''}`} aria-label={t('Микрофон', 'Микрофон')} onClick={store.listen}>🎤</button>
        <button id="aiChatSend" className="ai-send-btn" disabled={state.busy || !state.draft.trim()} aria-label={t('Жіберу', 'Отправить')}>➤</button></form>
    </section>
    <section id="aiContactWindow" className={`ai-contact-window${state.panel === 'contact' ? '' : ' hidden'}`} role="dialog" aria-label={t('Контакт', 'Контакт')}>
      <header className="ai-chat-header"><div className="ai-chat-header-info"><h3>{t('Контакт', 'Контакт')}</h3><p>{t('Әкімшімен чат', 'Чат с администратором')}</p></div>
        <button id="aiContactBack" className="ai-chat-icon-btn" aria-label={t('Артқа', 'Назад')} onClick={() => store.open('chat')}>←</button><span id="aiContactClose">{close}</span></header>
      <div className="ai-contact-body"><div id="aiContactThreadMessages" className="ai-contact-thread-messages" aria-live="polite">{state.contactMessages.map(message => <div className={`ai-contact-thread-message is-${message.sender}`} key={message.id}>
        <div className="ai-contact-thread-meta">{message.sender === 'admin' ? t('Әкімші', 'Администратор') : t('Сіз', 'Вы')}</div><div className="ai-contact-thread-bubble">{message.text}</div></div>)}</div>
        <div id="aiContactThreadStatus" role="status">{state.contactError ? t('Байланыс қатесі. Қайталаңыз.', 'Ошибка связи. Повторите.') : !state.contactMessages.length ? t('Хабарлама жазыңыз.', 'Напишите сообщение.') : ''}</div>
        <form id="aiContactForm" className="ai-contact-composer" onSubmit={e => { e.preventDefault(); void store.sendContact(); }}>
          <textarea id="aiContactMessage" className="ai-contact-composer-textarea" aria-label={t('Хабарлама', 'Сообщение')} required value={state.contactDraft} onChange={e => store.contactDraft(e.target.value)} />
          <button id="aiContactSubmit" className="ai-contact-submit" disabled={state.contactBusy || !state.contactDraft.trim()}>{state.contactBusy ? t('Жіберілуде…', 'Отправляется…') : t('Жіберу', 'Отправить')}</button></form></div>
    </section>
    <section id="aiSpeechWindow" className={`ai-speech-window${state.panel === 'speech' ? '' : ' hidden'}`} role="dialog" aria-label={t('Сөзді салыстыру', 'Сравнение слов')}>
      <header className="ai-chat-header"><div className="ai-chat-header-info"><h3>{t('Сөзді салыстыру', 'Сравнение слов')}</h3><p>{t('Сөздерді анық айтыңыз', 'Произнесите слово')}</p></div><span id="aiSpeechClose">{close}</span></header>
      <div className="ai-speech-body"><div className="ai-speech-target" id="aiSpeechTargetWord">{word.word}</div><div className="ai-speech-hint" id="aiSpeechHint">💡 {word.hint}</div>
        <button id="aiSpeechMicBtn" className={`ai-speech-mic-btn${state.listening ? ' listening' : ''}`} disabled={state.busy} onClick={store.listen}>{state.listening ? t('Тоқтату', 'Остановить') : t('Жазуды бастау', 'Начать запись')}</button>
        <p id="aiSpeechStatus" className="ai-speech-status" role="status">{state.busy ? t('Тексерілуде…', 'Проверяем…') : state.status || state.spoken || t('Басып, сөзді айтыңыз', 'Нажмите и произнесите слово')}</p>
        <div id="aiSpeechResult" className={`ai-speech-result${state.evaluation ? '' : ' hidden'}`}><div id="aiSpeechScore" className="ai-speech-score">{state.evaluation && `${t('Мәтін сәйкестігі', 'Совпадение текста')}: ${state.evaluation.score}%`}</div><div id="aiSpeechFeedback">{state.evaluation?.feedback}</div></div>
        <div className="ai-speech-controls"><button id="aiSpeechRetryBtn" className="btn btn-secondary" onClick={store.retry}>{t('Қайталау', 'Повторить')}</button><button id="aiSpeechNextBtn" className="btn btn-primary" onClick={store.next}>{t('Келесі сөз ✓', 'Следующее слово ✓')}</button></div>
      </div>
    </section>
  </div>;
}
