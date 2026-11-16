import { createTextRecordingStore } from '../textRecording/store';
import type { ScreenNavigator } from '../navigation/screenNavigator';
import type { GradeStore } from '../menus/gradeStore';
import type { AudioWindow } from '../audio/types';
import { profileStore } from '../profile/profileRuntime';

export function installTextRecording(navigator: ScreenNavigator, grades: GradeStore, stopOtherAudio: () => void, app = window as AudioWindow & { showReward?: () => void }) {
  const store = createTextRecordingStore({
    getStream: () => app.navigator.mediaDevices.getUserMedia({ audio: true }), recorder: stream => new MediaRecorder(stream),
    createUrl: blob => URL.createObjectURL(blob), revokeUrl: url => URL.revokeObjectURL(url),
    stopOtherAudio, reward: () => app.showReward?.(),
  });
  const previous = app.stopReading; app.stopReading = store.reset;
  const releaseNavigation = navigator.register({ name: 'react-text-recording', leave: store.close,
    enter({ to }) { if (to === 'g4Task3') store.open(); },
  });
  let learner = profileStore.getSnapshot().userId, grade = grades.getSnapshot().current;
  const sync = () => {
    const nextLearner = profileStore.getSnapshot().userId, nextGrade = grades.getSnapshot().current;
    if (learner !== nextLearner || grade !== nextGrade) store.reset();
    learner = nextLearner; grade = nextGrade;
  };
  const releaseProfile = profileStore.subscribe(sync), releaseGrade = grades.subscribe(sync);
  const hidden = () => { if (app.document.hidden) store.reset(); };
  app.document.addEventListener('visibilitychange', hidden); app.addEventListener('pagehide', store.reset);
  return { store, dispose() {
    releaseNavigation(); releaseProfile(); releaseGrade(); store.close(); app.stopReading = previous;
    app.document.removeEventListener('visibilitychange', hidden); app.removeEventListener('pagehide', store.reset);
  } };
}
