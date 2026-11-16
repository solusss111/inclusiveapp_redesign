import { createAssistantStore } from '../assistant/store';
import { evaluate } from '../assistant/api';
import { profileStore } from '../profile/profileRuntime';
import type { ScreenNavigator } from '../navigation/screenNavigator';
import { subscribeToPracticeLocale } from './bridge';
import type { AudioWindow } from '../audio/types';
export function installAssistant(navigator: ScreenNavigator, app = window as AudioWindow & { getAIEvaluation?: typeof evaluate; speakText?: (text: string, lang?: string) => void }) {
  const store = createAssistantStore(app);
  app.chatbotControls = { clearPendingReply: store.clearPendingReply, stopRecognition: store.stopRecognition };
  app.chatbotTTS = { stop: store.stop, ownsAudio: store.ownsAudio };
  app.getAIEvaluation = evaluate; app.speakText = (text, lang) => { void store.speak(text, lang); };
  const releaseNav = navigator.register({ name: 'react-assistant', leave: store.close });
  let user = profileStore.getSnapshot().userId;
  const releaseProfile = profileStore.subscribe(() => {
    const profile = profileStore.getSnapshot(), panel = store.getSnapshot().panel;
    if (user !== profile.userId) { user = profile.userId; store.resetIdentity(); }
    if ((panel === 'speech' && !profile.aiWidgets.speech) || ((panel === 'chat' || panel === 'contact') && !profile.aiWidgets.chat)) store.close();
  });
  const releaseLocale = subscribeToPracticeLocale(store.stop), hidden = () => { if (document.hidden) store.stop(); };
  app.addEventListener('pagehide', store.close); document.addEventListener('visibilitychange', hidden);
  return { store, dispose() { releaseNav(); releaseProfile(); releaseLocale(); store.dispose(); app.removeEventListener('pagehide', store.close); document.removeEventListener('visibilitychange', hidden);
    delete app.chatbotControls; delete app.chatbotTTS; delete app.getAIEvaluation; delete app.speakText;
  } };
}
