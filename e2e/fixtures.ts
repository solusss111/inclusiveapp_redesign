import { expect, test as base } from '@playwright/test';

// Layout/narration tests do not need to download 241 MB of weights per context.
// Real cold loading/inference is verified separately against the deployed worker.
export const test = base.extend({
  page: async ({ page }, providePage) => {
    // Most UI tests exercise the universal dedicated-worker fallback. Shared
    // transport and navigation lifetime have separate unit and real-model checks.
    await page.addInitScript(() => Object.defineProperty(window, 'SharedWorker', { value: undefined, configurable: true }));
    await page.route('**/js/phoneme-worker.js*', route => route.fulfill({
      contentType: 'text/javascript',
      body: `self.onmessage = ({ data }) => {
        if (data.type === 'load') self.postMessage({ id:data.id, ready:true });
        else self.postMessage({ id:data.id, segments:[] });
      };`,
    }));
    await providePage(page);
  },
});

export { expect, type Locator, type Page } from '@playwright/test';

/**
 * The home screen (class picker) has its own top bar with language and
 * settings only.
 */
export async function leaveHome(page: import('@playwright/test').Page, screen = 'grade2Menu') {
  await page.evaluate(screen => {
    if (document.querySelector('#levelsScreen.active')) (window as unknown as { showScreen(id: string): void }).showScreen(screen);
  }, screen);
}

/** Opens the home settings panel and flips the theme switch inside it. */
export async function toggleHomeTheme(page: import('@playwright/test').Page) {
  const button = page.locator('#homeSettingsButton');
  if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
  await page.locator('label.switch:has(#theme_toggle_input)').click();
  await page.keyboard.press('Escape');
}

/** The junior menu has no class picker; tests switch between Дайындық and 1-сынып directly. */
export async function selectJunior(page: import('@playwright/test').Page, grade: number | string) {
  await page.evaluate(grade => (window as unknown as { CorexGrades: { selectJunior(grade: number): void } }).CorexGrades.selectJunior(grade), Number(grade));
}

type Page = import('@playwright/test').Page;

/** Closes the praise that follows every correct answer; the exercise then moves on by itself. */
export async function acceptPraise(page: Page) {
  const dialog = page.locator('#rewardModal');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button').click();
  await expect(dialog).toBeHidden();
}

/** Closes «Қате / Ошибка», shown by the exercises that explain a mistake in a dialog. */
export async function acceptMistake(page: Page) {
  const dialog = page.locator('#errorModal');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button').click();
  await expect(dialog).toBeHidden();
}

/** Opens a thematic module of a class menu. */
export async function openModule(page: Page, module: string, menu = 'grade0Menu') {
  await page.locator(`#${menu}.active [data-curriculum-module="${module}"]`).click();
  await expect(page.locator('#curriculumCatalog')).toHaveClass(/active/);
}

/**
 * Walks the topics of the open module to an activity or a lesson. It uses the
 * visible buttons only: an exercise without a way in must fail the test.
 */
export async function findEntry(page: Page, id: string) {
  const catalog = page.locator('#curriculumCatalog'), entry = catalog.locator(`[data-activity="${id}"], [data-lesson="${id}"]`);
  async function search(): Promise<boolean> {
    if (await entry.count()) return true;
    const topics = await catalog.locator('[data-topic-group]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-topic-group')!));
    for (const topic of topics) {
      await catalog.locator(`[data-topic-group="${topic}"]`).click();
      if (await search()) return true;
      await catalog.locator('.curriculum-toolbar button').first().click();
    }
    return false;
  }
  expect(await search(), `No way to ${id} in this module`).toBe(true);
  return entry;
}

/** Class menu → module → topics → exercise, the way a learner goes. */
export async function openEntry(page: Page, id: string, module: string, menu = 'grade0Menu') {
  await openModule(page, module, menu);
  await (await findEntry(page, id)).click();
}
