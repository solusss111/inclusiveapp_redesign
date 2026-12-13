import { lessonIcon } from '../curriculum/presentation';
import { identity } from '../curriculum/session';
import type { Lesson } from '../curriculum/types';
import type { GradeMenuDefinition, MenuAction } from './definitions';

/** Thematic modules of the class menus. Every lesson and activity belongs to one of them. */
export const modules = {
  math: { labels: ['Математика', 'Математика'], icon: '🔢' },
  listening: { labels: ['Тыңдау', 'Слушаем'], icon: '🎧' },
  breathing: { labels: ['Тыныс', 'Дыхание'], icon: '🫁' },
  phonetics: { labels: ['Дыбыстау', 'Произносим'], icon: '👄' },
  speech: { labels: ['Сөйлеу', 'Речь'], icon: '🗣️' },
  comprehension: { labels: ['Түсіну', 'Понимание'], icon: '📖' },
  sentence: { labels: ['Сөйлем', 'Предложения'], icon: '🧩' },
  spatial: { labels: ['Бағыттар', 'Ориентация'], icon: '🧭' },
} as const satisfies Record<string, { labels: readonly [string, string]; icon: string }>;
export type ModuleKey = keyof typeof modules;
export const moduleKeys = Object.keys(modules) as ModuleKey[];

export type CatalogAction = Exclude<MenuAction, { kind: 'module' }>;
export interface CatalogItem {
  id: string; labels: [string, string]; icon: string; module: ModuleKey; action: CatalogAction;
  /** Menu the activity came from: the exercise reads its context and its «Артқа» target from it. */
  source?: string;
  /** Key of the saved lesson result, for the completed mark. */
  progressKey?: string;
}
export interface Topic { key: string; labels: [string, string]; icon: string; children: Topic[]; items: CatalogItem[] }
type TopicStep = [key: string, kk: string, ru: string, icon: string];

/** Grade 2 repeats the shared 0–1 programme and keeps its own progress. */
export const isJuniorProgram = (grade: number) => grade <= 2;
export const juniorCopy = (lesson: Lesson): Lesson => ({ ...lesson, grade: 2, sourceGrade: lesson.grade, progressScope: 'junior-copy' });

const isMenu = (screen: string) => /Menu$/.test(screen) || ['sentenceModuleScreen', 'learningHubScreen'].includes(screen);

const activityModules: [RegExp, ModuleKey][] = [
  [/^(g2Task4|numbers|count)$/, 'math'],
  [/Spatial|^g4Task6$/, 'spatial'],
  [/^(sentenceBuilderScreen|g2VerbModule|g0SentenceEkpin)$/, 'sentence'],
  [/^one-breath$/, 'breathing'],
  [/^(articulation|g0ArticulationLessons|g0QSoundAdventure|g0TaskSyllables|g2Task3)$/, 'phonetics'],
  [/^(g0AutumnStory|g2Task6|g4Task[123])$/, 'comprehension'],
  [/^(rhythm|tempo|pitch|repeat-rhythm|voicePresenceScreen|g3Task1|g4Task5|g3SingerVoices|g0Task1|g0Task5)$/, 'listening'],
];
function activityModule(id: string, category?: string): ModuleKey {
  return category ? 'listening' : activityModules.find(([pattern]) => pattern.test(id))?.[1] ?? 'speech';
}
const titles: Record<string, [string, string]> = {
  g0Task2: ['Пойыз', 'Поезд'],
  syllables: ['Буындап оқу (Дауыс)', 'Чтение по слогам (Голос)'],
};

function activities(grade: number, menus: GradeMenuDefinition[]): CatalogItem[] {
  const junior = isJuniorProgram(grade), seen = new Set<string>(), result: CatalogItem[] = [];
  const own = `grade${grade}Menu`;
  for (const menu of menus) {
    // Upper classes share only the recognition sounds with the junior menus.
    const shared = !junior && menu.id === 'grade0SoundsMenu';
    if (junior ? menu.grade !== undefined : menu.id !== own && !shared) continue;
    for (const entry of menu.activities ?? menu.entries) {
      const { action } = entry;
      if (action.kind === 'lesson' || action.kind === 'module' || (action.kind === 'screen' && isMenu(action.screen))) continue;
      if (seen.has(entry.id) || (shared && !entry.soundCategory)) continue;
      seen.add(entry.id);
      result.push({ id: entry.id, labels: titles[entry.id] ?? entry.labels, icon: entry.icon, action, source: menu.id,
        module: activityModule(entry.id, entry.soundCategory) });
    }
  }
  return result;
}

const screenLesson = (id: string, module: ModuleKey, icon: string, screen: string, kk: string, ru: string): CatalogItem =>
  ({ id, module, icon, labels: [kk, ru], action: { kind: 'screen', screen } });

function lessonItem(lesson: Lesson, id = lesson.id, suffix: [string, string] = ['', '']): CatalogItem {
  return { id, labels: [lesson.title + suffix[0], lesson.title + suffix[1]], icon: lessonIcon(lesson),
    module: lesson.id === 'one-breath' ? 'breathing' : lesson.category,
    action: { kind: 'lesson', lesson }, progressKey: identity(lesson) };
}
function juniorLessons(lessons: Lesson[]): CatalogItem[] {
  const preparatory = new Set(lessons.filter(lesson => lesson.grade === 0).map(lesson => lesson.id));
  return lessons.filter(lesson => lesson.grade < 2).flatMap(lesson => {
    // The breathing exercise and «Дыбыс ажырату» replace these two drafts in the shared section.
    if (lesson.id === 'one-breath') return [];
    if (lesson.id === 'voice-strength') return lesson.grade === 1 ? []
      : [screenLesson('dybys-azhyratu', 'speech', '🎧', 'g0TaskDybysAzhyratu', 'Дыбыс ажырату', 'Различение звуков')];
    const repeated = lesson.grade === 1 && preparatory.has(lesson.id);
    return [lessonItem(lesson, repeated ? lesson.id + '-variant-1' : lesson.id, repeated ? [' · 2-нұсқа', ' · вариант 2'] : undefined)];
  });
}
function catalogLessons(grade: number, lessons: Lesson[]): CatalogItem[] {
  if (grade < 2) return [...juniorLessons(lessons),
    screenLesson('speech-pyramids', 'speech', '🧩', 'speechPyramids', 'Сөйлем құрау', 'Составляем предложения')];
  if (grade === 2) return [
    ...juniorLessons(lessons).map(item => {
      if (item.action.kind !== 'lesson') return item;
      const lesson = juniorCopy(item.action.lesson);
      return { ...item, action: { ...item.action, lesson }, progressKey: identity(lesson) };
    }),
    screenLesson('math-misaldary', 'math', '🧮', 'g2MathMisaldary', 'Математика мысалдары', 'Математические примеры'),
    screenLesson('g2-punctuation', 'speech', '❓', 'g2Punctuation', 'Тыныс белгілерін тап!', 'Найди знак препинания!'),
  ];
  return lessons.filter(lesson => lesson.grade === grade).map(lesson => lessonItem(lesson));
}

export function catalogItems(grade: number, lessons: Lesson[], menus: GradeMenuDefinition[]): CatalogItem[] {
  return [...catalogLessons(grade, lessons), ...activities(grade, menus)];
}
export function modulesFor(items: CatalogItem[]) {
  return moduleKeys.filter(key => items.some(item => item.module === key));
}

function same(value: string): TopicStep { return [value, value, value, '🔤']; }
function pairTopic(title: string): TopicStep[] {
  const first = title[0];
  if ('АӘОӨУҰҮЫІИЭЕ'.includes(first)) {
    const band = 'АӘО'.includes(first) ? 'А · Ә · О' : 'УҰҮӨ'.includes(first) ? 'У · Ү · Ө' : 'Ы · І · И · Е';
    return [['vowels', 'Дауысты дыбыстар', 'Гласные', '🔤'], same(band), same(title)];
  }
  const band = 'МНЛРТ'.includes(first) ? 'М · Н · Л · Р · Т' : 'ПБФ'.includes(first) ? 'П · Б · Ф'
    : 'СЗШЖДЧЩ'.includes(first) ? 'С · Ш · Д · Ч' : 'К · Г · Қ · Х';
  const path: TopicStep[] = [['consonants', 'Дауыссыз дыбыстар', 'Согласные', '🔤'], same(band)];
  if (band === 'К · Г · Қ · Х') path.push(same(first === 'Қ' ? 'Қ · Х · Һ' : 'К · Г · Х'));
  return [...path, same(title)];
}
function comprehensionTopic(id: string, title: string, icon: string): TopicStep[] {
  if (/Диалог/.test(title) || id === 'g4Task2') return [['dialogues', 'Диалогтар', 'Диалоги', '💬']];
  if (/phrase|sentence/.test(id)) return [['phrases', 'Сөйлемдер', 'Фразы', '📝']];
  if (/objects/.test(id)) return [['objects', 'Заттар', 'Предметы', '🧸']];
  const kind: TopicStep = /library|school|familiar|extended-14|disputed/.test(id) ? ['school', 'Мектеп пен кітаптар', 'Школа и книги', '📚']
    : /walk|seed|birds|unfamiliar|extended-15/.test(id) ? ['nature', 'Табиғат', 'Природа', '🌳'] : ['stories', 'Әңгімелер', 'Истории', '📖'];
  return [kind, [title, title, title, icon]];
}
export function topicPath(item: CatalogItem): TopicStep[] {
  const { id, module, icon } = item, title = item.labels[0].split(' · ')[0];
  switch (module) {
    case 'listening':
      if (/^(g0Task3|g0Task5|g3Task1|g4Task5|g3SingerVoices|rhythm|tempo|pitch|repeat-rhythm)$/.test(id)) return [['music', 'Музыка', 'Музыка', '🎵']];
      if (/^(g0Task4|g0Task6|g0TaskWild)$/.test(id)) return [['nature', 'Табиғат', 'Природа', '🌳']];
      return [['everyday', 'Күнделікті дыбыстар', 'Звуки вокруг', '🏠']];
    case 'phonetics':
      if (/^[А-ЯӘҒҚҢӨҰҮҺІЁ]\s*[–—-]\s*[А-ЯӘҒҚҢӨҰҮҺІЁ]$/u.test(title)) return pairTopic(title);
      if (/syllable|Syllables|^g2Task3$/.test(id)) return [['syllables', 'Буындар', 'Слоги', '👏']];
      return [['articulation', 'Артикуляция', 'Артикуляция', '👄']];
    case 'comprehension': return comprehensionTopic(id, title, icon);
    case 'speech':
      if (id === 'g2-punctuation') return [['punctuation', 'Тыныс белгілері', 'Знаки препинания', '❓']];
      if (id === 'speech-pyramids') return [['speech-pyramids', 'Сөйлемдер', 'Предложения', '🧩']];
      if (/Frog|^g0Task2$|DShak/.test(id)) return [['games', 'Дауыс ойындары', 'Игры с голосом', '🎲']];
      if (/stress|^g3Task[35]$|syntagm/.test(id)) return [['words', 'Сөздер мен екпін', 'Слова и ударение', '🗣️']];
      return [['voice', 'Дауыс пен интонация', 'Голос и интонация', '🎤']];
    case 'math': {
      if (/times|multiply/.test(id)) {
        const band = Number(id.split('-').at(-1)) <= 5 ? '2 · 3 · 4 · 5' : '6 · 7 · 8 · 9';
        return [['multiply', 'Көбейту', 'Умножение', '✖️'], [band, band, band, '✖️']];
      }
      if (/division/.test(id)) return [['division', 'Бөлу', 'Деление', '➗']];
      if (/compar|^g2Task4$/.test(id)) return [['signs', 'Таңбалар', 'Знаки', '➕']];
      return [['numbers', 'Сандар', 'Числа', '🔢']];
    }
    default: return [];
  }
}

export function topicTree(module: ModuleKey, items: CatalogItem[]): Topic {
  const { labels, icon } = modules[module];
  const root: Topic = { key: module, labels: [...labels], icon, children: [], items: [] };
  for (const item of items) {
    if (item.module !== module) continue;
    let branch = root; branch.items.push(item);
    for (const [key, kk, ru, stepIcon] of topicPath(item)) {
      let child = branch.children.find(topic => topic.key === key);
      if (!child) { child = { key, labels: [kk, ru], icon: stepIcon, children: [], items: [] }; branch.children.push(child); }
      child.items.push(item); branch = child;
    }
  }
  return root;
}
/** Walks to the open topic. A key that this class does not have is skipped. */
export function openTopic(root: Topic, path: string[]) {
  return path.reduce((branch, key) => branch.children.find(child => child.key === key) ?? branch, root);
}
/** A short list opens at once; a long one is split into its topics first. */
export const showsItems = (topic: Topic) => topic.items.length <= 6 || !topic.children.length;
