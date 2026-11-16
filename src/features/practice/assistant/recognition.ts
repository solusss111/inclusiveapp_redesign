interface RecognitionResult { isFinal: boolean; [index: number]: { transcript: string } }
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: { length: number; [index: number]: RecognitionResult } }) => void) | null;
  onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; abort(): void;
}
export function createRecognition() {
  let active: Recognition | null = null;
  const stop = () => { const old = active; active = null; if (old) { old.onresult = old.onerror = old.onend = null; old.abort(); } };
  return { stop, start(lang: string, result: (text: string, final: boolean) => void, failed: () => void, ended: () => void) {
    stop();
    const app = window as Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Constructor = app.SpeechRecognition || app.webkitSpeechRecognition;
    if (!Constructor) { failed(); return; }
    const recognition = new Constructor(); active = recognition;
    recognition.lang = lang; recognition.continuous = false; recognition.interimResults = true;
    recognition.onresult = event => {
      if (active !== recognition) return;
      const text = Array.from({ length: event.results.length }, (_, i) => event.results[i][0].transcript).join(' ');
      result(text, event.results[event.results.length - 1].isFinal);
    };
    recognition.onerror = () => { if (active === recognition) { stop(); failed(); } };
    recognition.onend = () => { if (active === recognition) { active = null; ended(); } };
    try { recognition.start(); } catch { stop(); failed(); }
  } };
}
