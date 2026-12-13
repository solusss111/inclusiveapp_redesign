import type { AudioWindow } from '../audio/types';
import { createCurriculumStore } from '../curriculum/store';
import { createCurriculumPlayback } from '../curriculum/playback';
import { createCurriculumProgress } from '../curriculum/progress';
import { lessonIcon } from '../curriculum/presentation';
import { catalogItems, type CatalogItem, type ModuleKey } from '../menus/catalog';
import type { Lesson, SessionState } from '../curriculum/types';
import type { ScreenNavigator } from '../navigation/screenNavigator';
import type { GradeRuntime } from './grades';
import { getPracticeLocale, subscribeToPracticeLocale } from './bridge';

type CurriculumWindow = AudioWindow & {
  CorexCurriculumContent: { lessons: Lesson[] };
  CorexCurriculumUI?: {
    open(grade: number, parent: string, module?: ModuleKey): void; openLesson(lesson: Lesson, from?: string): void; lessonIcon: typeof lessonIcon;
    getState(): Partial<SessionState> & { grade: number; lesson?: string; active: boolean; playing: boolean };
  };
  showReward?(next?: () => void): void;
  playError?(): void;
};
interface Services { grades: GradeRuntime; openSyllables(from: string): void }

const isMenu = (screen: string) => /^grade.*Menu$/.test(screen) || ['sentenceModuleScreen', 'learningHubScreen'].includes(screen);

/** Only menu entry points remain global; React owns both screens and the lesson state. */
export function installPracticeCurriculum(navigator: ScreenNavigator, { grades, openSyllables }: Services, app = window as CurriculumWindow) {
  const previous = app.CorexCurriculumUI, { lessons } = app.CorexCurriculumContent;
  /** True while an activity opened from the catalog is on screen. */
  let visiting = false;
  function openActivity({ action, source = 'curriculumCatalog' }: CatalogItem) {
    if (action.kind === 'syllables') openSyllables(source);
    else if (action.kind !== 'lesson') grades.openExercise(action, source);
    visiting = true;
  }
  const store = createCurriculumStore({
    lessons, player: createCurriculumPlayback(app), items: grade => catalogItems(grade, lessons, grades.menus),
    selectGrade: grades.store.select, openActivity,
    progress: createCurriculumProgress(() => app.localStorage), getLocale: getPracticeLocale,
    getLearner: () => null, navigate: navigator.navigate,
    reward: next => { if (app.showReward) app.showReward(next); else next(); }, error: () => app.playError?.(),
  });
  app.CorexCurriculumUI = {
    open: store.openCatalog, openLesson: store.openLesson, lessonIcon,
    getState() {
      const { practice, catalog } = store.getSnapshot();
      return { ...practice?.state, grade: practice?.active ? practice.lesson.grade : catalog.grade,
        lesson: practice?.lesson.id, active: Boolean(practice?.active), playing: Boolean(practice?.playing) };
    },
  };
  const releaseNavigation = navigator.register({ name: 'react-curriculum',
    leave({ to }) {
      store.leave();
      const returning = visiting && isMenu(to);
      if (returning || ['levelsScreen', 'curriculumCatalog'].includes(to)) visiting = false;
      // An activity returns to the topic it was opened from, not to the menu it used to belong to.
      if (returning) navigator.navigate('curriculumCatalog');
    },
    enter: ({ to }) => { if (to === 'curriculumCatalog') store.refreshProgress(); } });
  const releaseLocale = subscribeToPracticeLocale(() => store.setLocale(getPracticeLocale()));
  const hidden = () => { if (app.document.hidden) store.stop(); };
  app.addEventListener('pagehide', store.stop); app.document.addEventListener('visibilitychange', hidden);
  return { store, dispose() {
    releaseNavigation(); releaseLocale();
    app.removeEventListener('pagehide', store.stop); app.document.removeEventListener('visibilitychange', hidden);
    store.dispose();
    if (previous === undefined) delete app.CorexCurriculumUI; else app.CorexCurriculumUI = previous;
  } };
}
