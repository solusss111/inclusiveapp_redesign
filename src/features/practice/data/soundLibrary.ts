import content from './sounds.json';
import { shuffle } from '../learning/session';
import type { ListeningItem } from '../learning/content';
type Category = { labels: [string, string]; icon: string; screen: string; sounds: [number, string, string, string, string, string][] };
const categories = content.categories as unknown as Record<string, Category>;
function stages(grade: number, category: string) {
  if (grade === 2 && category === 'instruments') return ['start', 'extended'];
  if (grade === 4 && category === 'technical') return ['standard', 'vehicles'];
  return ['standard'];
}
function profile(grade: number, category: string, stage = stages(grade, category)[0]) {
  if (!Number.isInteger(grade) || grade < 0 || grade > 4 || !Object.prototype.hasOwnProperty.call(categories, category) || !stages(grade, category).includes(stage)) throw new Error('Unknown sound profile');
  let rows = categories[category].sounds.filter(([first]) => first <= grade);
  let objectiveCodes = (content.objectives as Record<string, string[][]>)[category]?.[grade] || [];
  if (stage === 'start') { rows = rows.slice(0, 4); objectiveCodes = ['2.1.1.1']; }
  if (stage === 'vehicles') { rows = categories.transport.sounds.filter(([, id]) => ['car', 'truck', 'tractor'].includes(id)); objectiveCodes = ['4.1.1.17']; }
  return { grade, table: 5 + 2 * grade, exerciseId: 'recognition', category, stage, objectiveCodes,
    items: rows.map(([, id, kk, ru, icon, audio]) => ({ id, answer: id, kk, ru, icon, audio })) };
}
function options(items: ListeningItem[], target: ListeningItem) { return shuffle([target, ...shuffle(items.filter(item => item.id !== target.id)).slice(0, 2)]); }
export const soundLibrary = { categories, stages, profile, options };
