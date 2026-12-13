import { describe, expect, it } from 'vitest';
import curriculum from '../data/curriculum.json';
import { soundLibrary } from '../data/soundLibrary';
import type { Lesson } from '../curriculum/types';
import { catalogItems, modulesFor, openTopic, showsItems, topicTree } from './catalog';
import { createGradeMenus } from './definitions';

const lessons = curriculum.lessons as unknown as Lesson[];
const menus = createGradeMenus(lessons, soundLibrary);
const items = (grade: number) => catalogItems(grade, lessons, menus);

describe('lesson catalog', () => {
  it('lists every lesson and activity once and keeps it reachable through short topics', () => {
    for (let grade = 0; grade < 5; grade++) {
      const all = items(grade), ids = all.map(item => item.id);
      expect(new Set(ids).size).toBe(ids.length);
      const reached: string[] = [];
      for (const module of modulesFor(all)) {
        const walk = (path: string[]) => {
          const topic = openTopic(topicTree(module, all), path);
          if (showsItems(topic)) reached.push(...topic.items.map(item => item.id));
          else {
            // A topic with subtopics must not hide lessons that belong to none of them.
            expect(new Set(topic.children.flatMap(child => child.items)).size).toBe(topic.items.length);
            topic.children.forEach(child => walk([...path, child.key]));
          }
        };
        walk([]);
      }
      expect(reached.sort()).toEqual([...ids].sort());
    }
  });
  it('gives classes 0 and 1 one programme and class 2 a copy with its own progress', () => {
    expect(items(0)).toEqual(items(1));
    const second = items(2);
    for (const item of items(0)) if (item.id !== 'speech-pyramids') {
      const copy = second.find(other => other.id === item.id);
      expect(copy).toBeDefined();
      if (item.progressKey) expect(copy!.progressKey).not.toBe(item.progressKey);
    }
    expect(second.map(item => item.id)).toEqual(expect.arrayContaining(['math-misaldary', 'g2-punctuation']));
    expect(items(0).map(item => item.id)).not.toContain('math-misaldary');
  });
  it('has both languages and an icon for every item', () => {
    for (let grade = 0; grade < 5; grade++) for (const item of items(grade)) expect([...item.labels, item.icon].every(Boolean)).toBe(true);
  });
  it('keeps the parent topic when a saved path is unknown', () => {
    const root = topicTree('math', items(3));
    expect(openTopic(root, ['missing'])).toBe(root);
  });
});
