import { createChoicePlayback } from '../choiceExercises/playback';
import { createChoiceStore } from '../choiceExercises/store';
import { choiceScreenIds } from '../choiceExercises/content';
import type { ScreenNavigator } from '../navigation/screenNavigator';
import { profileStore } from '../profile/profileRuntime';
import type { AudioWindow } from '../audio/types';
export function installChoiceExercises(navigator: ScreenNavigator, app = window as AudioWindow & { showReward?(): void; CorexGrades?: { recordListening(objective: string, result: Record<string, unknown>): void } }) {
  const playback = createChoicePlayback(app);
  const store = createChoiceStore({ ...playback, reward: () => app.showReward?.(), record: (mode, result) => app.CorexGrades?.recordListening(mode === 'claps' ? '2.1.1.19' : `2.1.1.4:${mode}`, result) });
  app.stopChoicePractice = store.pause; app.stopChoiceSynthesis = playback.stopSynthesis;
  const release = navigator.register({ name: 'react-choice-exercises', leave: store.close, enter: ({ to }) => { if (choiceScreenIds.includes(to)) store.open(to); } });
  let learner = profileStore.getSnapshot().userId;
  const releaseProfile = profileStore.subscribe(() => { const next = profileStore.getSnapshot().userId; if (next !== learner) { store.clearSamples(); learner = next; } });
  const hidden = () => { if (document.hidden) store.pause(); };
  app.addEventListener('pagehide', store.pause); document.addEventListener('visibilitychange', hidden);
  return { store, dispose() { release(); releaseProfile(); store.clearSamples(); store.close(); delete app.stopChoicePractice; delete app.stopChoiceSynthesis; app.removeEventListener('pagehide', store.pause); document.removeEventListener('visibilitychange', hidden); } };
}
