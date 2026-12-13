import { test, expect, openModule, type Locator, type Page } from './fixtures';

// Exercise real controls so navigation cannot pass solely because showScreen
// accepts the expected IDs. Scrolling is allowed on short mobile screens.
async function click(control: Locator) {
  await reachable(control);
  await control.click();
}
async function reachable(control: Locator) {
  await control.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await expect.poll(() => control.evaluate(element => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return box.width > 0 && box.height > 0 && !!hit && element.contains(hit);
  })).toBe(true);
}
async function settled(page: Page, id: string) {
  const screen = page.locator(`#${id}`);
  await expect(screen).toHaveClass(/active/);
  await expect.poll(() => screen.evaluate(element => element.getAnimations({ subtree: true })
    .some(animation => animation.playState === 'running' && animation.effect?.getTiming().iterations !== Infinity))).toBe(false);
}
async function openMenu(page: Page, locale: string, menu = 'grade0Menu') {
  await page.addInitScript(locale => {
    localStorage.setItem('locale', locale);
    localStorage.setItem('profileLang', locale);
  }, locale);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await settled(page, 'levelsScreen');
  await click(page.locator(`#gradePicker [data-destination="${menu}"]`));
  await settled(page, menu);
}
const catalog = (page: Page) => page.locator('#curriculumCatalog');
const back = (page: Page) => catalog(page).locator('.curriculum-toolbar button').first();

/** Visits every topic of the open module and calls `visit` where the tasks are listed. */
async function walk(page: Page, visit: () => Promise<void>) {
  const topics = await catalog(page).locator('[data-topic-group]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-topic-group')!));
  if (!topics.length) return visit();
  for (const topic of topics) {
    await catalog(page).locator(`[data-topic-group="${topic}"]`).click();
    await walk(page, visit);
    await back(page).click();
  }
}

const modules = {
  kk: ['Математика', 'Тыңдау', 'Тыныс', 'Дыбыстау', 'Сөйлеу', 'Түсіну', 'Сөйлем', 'Бағыттар'],
  ru: ['Математика', 'Слушаем', 'Дыхание', 'Произносим', 'Речь', 'Понимание', 'Предложения', 'Ориентация'],
};
for (const locale of ['kk', 'ru'] as const) test(`module names survive language round trips from ${locale}`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openMenu(page, locale, 'grade2Menu');
  for (const next of ['ru', 'kk', 'ru'] as const) {
    await page.locator(`#top-lang-btn-${next}`).click();
    await expect(page.locator('#grade2Menu .radial-item p')).toHaveText(modules[next]);
    await expect(page.locator('#grade0Menu .junior-card-label')).toHaveText(modules[next]);
  }
});

for (const viewport of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) for (const locale of ['kk', 'ru'] as const) {
  test(`every module opens readable topics and returns ${viewport.width}x${viewport.height} ${locale}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await openMenu(page, locale);
    const entries = page.locator('#grade0Menu [data-curriculum-module]');
    await expect(entries).toHaveCount(8);
    for (const module of await entries.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-curriculum-module')!))) {
      await reachable(page.locator(`#grade0Menu [data-curriculum-module="${module}"]`));
      await openModule(page, module);
      await settled(page, 'curriculumCatalog');
      const items = catalog(page).locator('#curriculum-lessons .radial-item');
      expect(await items.count()).toBeGreaterThan(0); expect(await items.count()).toBeLessThanOrEqual(6);
      const clashes = await items.evaluateAll(nodes => nodes.flatMap((node, index) => {
        const a = node.getBoundingClientRect();
        return nodes.slice(index + 1).filter(other => {
          const b = other.getBoundingClientRect();
          return Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < (Math.min(a.width, a.height) + Math.min(b.width, b.height)) / 2 - 1;
        }).map(other => [node.textContent, other.textContent]);
      }));
      expect(clashes).toEqual([]);
      for (const item of await items.all()) await reachable(item);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await click(back(page)); await settled(page, 'grade0Menu');
    }
    expect(errors).toEqual([]);
  });
}

const expected: Record<string, string[]> = {
  math: ['count', 'numbers'],
  listening: ['g0Task1', 'g0Task3', 'g0Task4', 'g0Task5', 'g0Task6', 'g0Task8', 'g0Task9', 'g0TaskEmotion', 'g0TaskTech2', 'g0TaskWild',
    'pitch', 'repeat-rhythm', 'rhythm', 'tempo', 'voicePresenceScreen'],
  breathing: ['one-breath'],
  phonetics: ['articulation', 'g0ArticulationLessons', 'g0QSoundAdventure', 'g0TaskSyllables'],
  speech: ['g0DShakJattugu', 'g0DShakTapsyrma', 'g0DauyspTask1', 'g0Task2', 'g0TaskFrog', 'syllables'],
  comprehension: ['g0AutumnStory'],
  sentence: ['g0SentenceEkpin', 'g2VerbModule', 'sentenceBuilderScreen'],
  spatial: ['grade0SpatialMatrixScreen'],
};
for (const [module, ids] of Object.entries(expected)) test(`every exercise of «${module}» opens from its topic and returns there`, async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await openMenu(page, 'ru');
  await openModule(page, module);
  const found: string[] = [];
  await walk(page, async () => {
    const activities = await catalog(page).locator('[data-activity]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-activity')!));
    for (const id of activities) {
      found.push(id);
      const entry = catalog(page).locator(`[data-activity="${id}"]`);
      await click(entry);
      await expect(catalog(page)).not.toHaveClass(/active/);
      await click(page.locator('.screen.active button:visible').filter({ hasText: /Назад|Работа со звуком|Вернуться|К вызову голоса/ }).first());
      await expect(entry).toBeVisible(); await expect(entry).toBeFocused();
    }
  });
  expect(found.sort()).toEqual(ids); expect(errors).toEqual([]);
});
