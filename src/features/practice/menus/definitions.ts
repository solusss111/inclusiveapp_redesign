import type { Lesson } from '../curriculum/types';
import { catalogItems, modules, modulesFor, type ModuleKey } from './catalog';
import type { SoundLibrary } from '../learning/listeningStore';
import type { ListeningMode } from '../learning/content';

export type MenuAction =
  | { kind: 'screen'; screen: string }
  | { kind: 'articulation' }
  | { kind: 'listening'; mode: Exclude<ListeningMode, 'recognition'> }
  | { kind: 'syllables' }
  | { kind: 'module'; module: ModuleKey }
  | { kind: 'lesson'; lesson: Lesson };

export interface MenuEntry {
  id: string; labels: [string, string]; icon: string; action: MenuAction;
  junior?: boolean; soundCategory?: string;
}
export interface GradeMenuDefinition {
  id: string; labels: [string, string]; colors: [string, string]; entries: MenuEntry[];
  /** Class menus show thematic modules; their own exercises are listed by the module catalog. */
  activities?: MenuEntry[];
  back: string; grade?: number; paged: boolean; size: number; centerSize: number; fontSize: number;
}

function screen(screen: string, icon: string, kk: string, ru: string): MenuEntry {
  return { id: screen, labels: [kk, ru], icon, action: { kind: 'screen', screen } };
}
const soundsEntry = () => screen('grade0SoundsMenu', '🔊', 'Дыбыспен жұмыс', 'Работа со звуком');
const articulation = (): MenuEntry => ({ id: 'articulation', icon: '👄', labels: ['Дыбыс картасы', 'Карта звуков'], action: { kind: 'articulation' } });
const syllables = (): MenuEntry => ({ id: 'syllables', icon: '🎓', labels: ['Буындап оқу', 'Чтение по слогам'], action: { kind: 'syllables' } });

export function createGradeMenus(lessons: Lesson[], sounds: SoundLibrary): GradeMenuDefinition[] {
  const menus: GradeMenuDefinition[] = [];
  const add = (id: string, labels: [string, string], entries: MenuEntry[], overrides: Partial<GradeMenuDefinition> = {}) => {
    menus.push({ id, labels, entries, colors: ['#FDB813', '#F5A623'], back: 'grade0Menu', paged: true,
      size: 700, centerSize: 160, fontSize: 28, ...overrides });
  };
  add('grade0Menu', ['1-деңгей', '1 уровень'], [
    soundsEntry(), screen('grade0DauyspenmMenu', '🗣️', 'Дауыспен жұмыс', 'Работа с голосом'),
    screen('grade0TynysByMenu', '🫁', 'Тыныспен жұмыс', 'Дыхательные упражнения'), articulation(),
    screen('sentenceModuleScreen', '🧩', 'Сөйлем', 'Предложение'),
    screen('grade0SpatialMatrixScreen', '🧭', 'Кеңістікке бағдарлау', 'Ориентация в пространстве'),
    screen('learningHubScreen', '🔢', 'Тыңдап үйрен', 'Слушай и учись'),
  ], { paged: false, back: 'levelsScreen' });
  add('sentenceModuleScreen', ['Сөйлем', 'Предложение'], [
    screen('g2VerbModule', '🏃', 'Етістік', 'Глагол'),
    screen('sentenceBuilderScreen', '🧩', 'Сөйлем құрастыру', 'Составление предложения'),
    screen('g0SentenceEkpin', '🔠', 'Екпінді әріп', 'Ударная буква'),
  ], { colors: ['#73C0FC', '#4F8FF7'], size: 640, centerSize: 170 });
  add('grade0DauysShakMenu', ['Дауыс шақыру', 'Вызов голоса'], [
    screen('g0DShakJattugu', '🏋️', 'Жаттығу', 'Упражнение'),
    screen('g0DShakTapsyrma', '📝', 'Тапсырма', 'Задание'),
    screen('g0ArticulationLessons', '👄', 'Артикуляция', 'Артикуляция'),
    screen('g0QSoundAdventure', 'Қ', 'Жоғалған Қ', 'Пропавшая Қ'),
    screen('g0AutumnStory', '🍂', 'Күзгі оқиға', 'Осенняя история'),
  ], { paged: false, back: 'grade0DauyspenmMenu', colors: ['#f97316', '#b45309'], fontSize: 22 });

  const recognition = (category: string): MenuEntry => {
    const definition = sounds.categories[category];
    return { ...screen(definition.screen, definition.icon, ...definition.labels), soundCategory: category,
      ...(category === 'instruments' && { labels: ['Аспаптар', 'Инструменты'] as [string, string] }) };
  };
  add('grade0SoundsMenu', ['Дыбыспен жұмыс', 'Работа со звуком'], [
    { ...screen('g0Task1', '🔊', 'Тану', 'Распознавание'), junior: true },
    recognition('instruments'), recognition('animals'),
    { ...screen('g0Task5', '🎵', 'Вальс / марш', 'Вальс / марш'), junior: true },
    recognition('nature'), recognition('transport'), recognition('household'), recognition('wild'),
    { ...screen('g0TaskSyllables', '👏', 'Буындар', 'Слоги'), junior: true },
    recognition('technical'), recognition('emotion'),
    { id: 'repeat-rhythm', icon: '🥁', labels: ['Ырғақты қайталау', 'Повтори ритм'], junior: true,
      action: { kind: 'screen', screen: 'g0TaskRepeatRhythm' } },
  ], { colors: ['#00C9FF', '#0084FF'], centerSize: 230, fontSize: 24 });
  add('grade0VoiceMenu', ['Дауыс', 'Голос'], [
    screen('g0Task2', '🚂', 'Поезд', 'Поезд'), screen('g0TaskFrog', '🐸', 'Бақа', 'Лягушка'),
    syllables(),
  ], { colors: ['#FF6B9D', '#C06C84'], back: 'grade0DauyspenmMenu' });
  add('grade0DauyspenmMenu', ['Дауыспен жұмыс', 'Работа с голосом'], [
    screen('g0DauyspTask1', '🎙️', 'Дауыстап, жай, сыбырлап', 'Громко, обычно, шёпотом'), screen('grade0DauysShakMenu', '📞', 'Дауыс шақыру', 'Вызов голоса'),
    screen('grade0VoiceMenu', '🎤', 'Дауыс', 'Голос'), syllables(),
  ], { colors: ['#a855f7', '#6d28d9'], fontSize: 22 });
  add('grade0TynysByMenu', ['Тыныспен жұмыс', 'Дыхательные упражнения'], [
    { id: 'one-breath', icon: '🌬️', labels: ['Бір тыныспен оқу', 'Чтение на одном дыхании'],
      action: { kind: 'screen', screen: 'g0TynysByOneBreath' } },
  ], { colors: ['#06b6d4', '#0891b2'], fontSize: 20 });
  add('grade2Menu', ['2-деңгей', '2 уровень'], [
    screen('g2Task3', '🔤', 'С-Ш', 'С-Ш'), screen('g2Task4', '📐', 'Математика', 'Математика'),
    screen('g2Task5', '⏱️', 'Сипаты', 'Свойства'), screen('g2Task6', '🎭', 'Ертегілер', 'Сказки'), articulation(), soundsEntry(),
  ], { grade: 2, size: 600, back: 'levelsScreen' });
  add('grade3Menu', ['3-деңгей', '3 уровень'], [
    screen('g3Task1', '🎼', 'Ырғақ', 'Ритм'), screen('g3Task2', '😊', 'Интонация', 'Интонация'),
    screen('g3Task3', '📝', 'Екпін', 'Ударение'), screen('g3Task5', '🗣️', 'Сөздер', 'Слова'),
    screen('g3SingerVoices', '🎙️', 'Әншілердің дауысы', 'Голоса певцов'),
    screen('g3Task6', '🎤', 'Әндер', 'Песни'), articulation(), soundsEntry(),
  ], { grade: 3, size: 600, back: 'levelsScreen' });
  add('grade4Menu', ['4-деңгей', '4 уровень'], [
    screen('g4Task1', '📖', 'Әңгіме', 'Рассказ'), screen('g4Task2', '💬', 'Диалог', 'Диалог'),
    screen('g4Task3', '📚', 'Мәтін', 'Текст'), screen('g4Task5', '🥁', 'Ырғақ', 'Ритм'),
    screen('g4Task6', '🧭', 'Бағыт', 'Направление'), articulation(), soundsEntry(),
  ], { grade: 4, size: 600, back: 'levelsScreen' });
  add('learningHubScreen', ['Тыңдап үйрен', 'Слушай и учись'], [
    ['numbers', '🔢', 'Санды тап', 'Найди число'], ['count', '👏', 'Неше рет естідің?', 'Сколько сигналов?'],
    ['rhythm', '🥁', 'Ырғақты таңда', 'Выбери ритм'], ['tempo', '⏱️', 'Тез / Баяу', 'Быстро / Медленно'],
    ['pitch', '🎵', 'Дыбыс биіктігі', 'Высота звука'],
  ].map(([mode, icon, kk, ru]) => ({ id: mode, icon, labels: [kk, ru], action: { kind: 'listening', mode: mode as Exclude<ListeningMode, 'recognition'> } })));

  menus.find(menu => menu.id === 'grade0SoundsMenu')!.entries.push({
    ...screen('voicePresenceScreen', '🗣️', 'Дауыс бар ма?', 'Есть ли голос?'), junior: true,
  });
  for (const menu of menus) {
    if (menu.id !== 'grade0Menu' && menu.grade === undefined) continue;
    menu.activities = menu.entries;
    menu.paged = false;
  }
  for (const menu of menus) {
    if (!menu.activities) continue;
    menu.entries = modulesFor(catalogItems(menu.grade ?? 0, lessons, menus)).map(module => ({
      id: module, labels: [...modules[module].labels], icon: modules[module].icon, action: { kind: 'module', module },
    }));
  }
  return menus;
}
