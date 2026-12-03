import { test as base } from '@playwright/test';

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
 * settings only; coins live on the other screens.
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
