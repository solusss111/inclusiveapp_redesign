import './data/runtime';
import { installAssistant } from './runtime/assistant';
import { installRewards } from './rewards/runtime';
import { installChoiceExercises } from './runtime/choiceExercises';
import { installTextRecording } from './runtime/textRecording';
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { PracticeApp } from "./PracticeApp";
import { installPracticeNavigation } from "./runtime/navigation";
import { NavigationContext } from "./navigation/navigationContext";
import { installPracticeLeaderboard } from './runtime/leaderboard';
import { leaderboardDialog } from './profile/leaderboardDialog';
import { installPracticeProfile } from './runtime/profile';
import { profileDialog, profileStore } from './profile/profileRuntime';
import { installPracticeAudio } from './audio/runtime';
import type { AudioWindow } from './audio/types';
import { stopPracticeInputStreams } from './runtime/audio';
import { installPracticeLearning } from './runtime/learning';
import { installPracticeCurriculum } from './runtime/curriculum';
import { installPracticeGrades } from './runtime/grades';
import { installPracticeReading } from './runtime/reading';
import { installPracticeCards } from './runtime/cards';
import { installPracticeVerbs } from './runtime/verbs';
import { installPracticeArticulation } from './runtime/articulation';
import { installArticulationLessons } from './runtime/articulationLessons';
import { installVowelPractice } from './runtime/vowels';
import { installVoiceModes } from './runtime/voiceModes';
import { installVoicePresence } from './runtime/voicePresence';

import { installTrainPractice } from './runtime/train';
import { installFrogPractice } from './runtime/frog';
import { installRepeatRhythm } from './runtime/repeatRhythm';
import { installOneBreath } from './runtime/oneBreath';
import { trainModel } from './train/modelRuntime';
import { PracticeShell } from './PracticeShell';
import './shell.css';
import './theme/sound-theme.css';
import { installLocale } from './locale/store';

installLocale();

const container = document.getElementById('practiceRoot');
if (!container) throw new Error('Practice root is missing');
const root = createRoot(container);
flushSync(() => root.render(<PracticeShell />));

// Register navigation before services attach their lifecycle hooks.
const navigator = installPracticeNavigation(window, document);
const audio = installPracticeAudio(window as AudioWindow, document, navigator, () => stopPracticeInputStreams(window as AudioWindow));
const assistant = installAssistant(navigator);
const grades = installPracticeGrades(navigator);
const articulation = installPracticeArticulation(navigator, grades.store, audio);
const articulationLessons = installArticulationLessons(navigator, grades.store, audio.stopContentPlayback);
const vowels = installVowelPractice(navigator, grades.store, audio.stopContentPlayback);
const voiceModes = installVoiceModes(navigator, grades.store, audio.stopContentPlayback);
const voicePresence = installVoicePresence(navigator, grades.store, audio);
const reading = installPracticeReading(navigator, grades.store);
const train = installTrainPractice(navigator, grades.store, trainModel, reading.alphabet, audio.stopAllAppAudio);
const frog = installFrogPractice(navigator, grades.store);
const repeatRhythm = installRepeatRhythm(navigator, grades.store, audio.stopAllAppAudio);
const textRecording = installTextRecording(navigator, grades.store, audio.stopAllAppAudio);
const choiceExercises = installChoiceExercises(navigator);
const oneBreath = installOneBreath(navigator, grades.store);
const cards = installPracticeCards(navigator, grades.store, audio.stopContentPlayback);
const verbs = installPracticeVerbs(navigator, grades.store, audio.stopContentPlayback);
const learning = installPracticeLearning(navigator);
const curriculum = installPracticeCurriculum(navigator);
const releaseRewards = installRewards();
const releaseProfile = installPracticeProfile();
const releaseLeaderboard = installPracticeLeaderboard();
const releaseLeaderboardNavigation = navigator.register({ name: 'react-leaderboard', leave: () => leaderboardDialog.close() });
const releaseProfileNavigation = navigator.register({ name: 'react-profile', leave: () => profileDialog.close() });

// The shell creates the portal hosts; all screen content shares this React root.
const headerRoot = document.getElementById('practiceHeaderRoot');
const mobileNavRoot = document.getElementById('practiceMobileNavRoot');
const topControlsRoot = document.getElementById('practiceTopControlsRoot');
const leaderboardRoot = document.getElementById('practiceLeaderboardRoot');
const profileRoot = document.getElementById('practiceProfileRoot');
if (!headerRoot || !mobileNavRoot || !topControlsRoot || !leaderboardRoot || !profileRoot) throw new Error('Practice shell roots are missing');
flushSync(() => root.render(
  <><PracticeShell navigator={navigator} />
  <NavigationContext.Provider value={navigator}>
    <PracticeApp headerRoot={headerRoot} mobileNavRoot={mobileNavRoot} topControlsRoot={topControlsRoot} leaderboardRoot={leaderboardRoot} profileRoot={profileRoot} learning={learning} curriculum={curriculum.store} grades={grades} reading={reading} cards={cards} verbs={verbs.store} articulation={articulation.store} articulationLessons={articulationLessons.store} vowels={vowels.store} voiceModes={voiceModes.store} voicePresence={voicePresence} train={train.store} frog={frog} repeatRhythm={repeatRhythm.store} oneBreath={oneBreath.store} textRecording={textRecording.store} choiceExercises={choiceExercises.store} assistant={assistant.store} />
  </NavigationContext.Provider></>,
));
void profileStore.refresh();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
    releaseLeaderboardNavigation();
    releaseProfileNavigation();
    releaseLeaderboard();
    releaseProfile();
    releaseRewards();
    articulation.dispose();
    articulationLessons.dispose();
    vowels.dispose();
    voiceModes.dispose();
    voicePresence.dispose();
    train.dispose();
    frog.dispose();
    repeatRhythm.dispose();
    oneBreath.dispose();
    textRecording.dispose();
    choiceExercises.dispose();
    assistant.dispose();
    grades.dispose();
    reading.dispose();
    cards.dispose();
    verbs.dispose();
    learning.dispose();
    curriculum.dispose();
    audio.dispose();
  });
}
