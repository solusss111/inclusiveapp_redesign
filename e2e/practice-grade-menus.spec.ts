import { expect, findEntry, openModule, selectJunior, test, type Page } from './fixtures';

type App = { showScreen(id: string): void; CorexGrades: { current: number; parent: string } };
const navigate = (page: Page, id: string) => page.evaluate(id => (window as unknown as App).showScreen(id), id);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('profileLang', 'kk');
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
});

test('React owns eleven menus and keeps the module, topic and lesson through translation', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await expect(page.locator('[data-grade-menu-root] .radial-menu-container[data-react-owned]')).toHaveCount(11);
  await expect(page.locator('[data-grade-menu-root] [onclick]')).toHaveCount(0);
  await expect(page.locator('script[src*="/js/grade-menu.js"]')).toHaveCount(0);
  await navigate(page, 'grade0Menu');
  await selectJunior(page, '1');
  await openModule(page, 'phonetics');
  const catalog = page.locator('#curriculumCatalog'), lesson = await findEntry(page, 'pair-0');
  const keys = () => catalog.locator('.radial-item').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-catalog-key')));
  const shown = await keys();
  await page.locator('#top-lang-btn-ru').click();
  await expect(catalog.locator('h2')).toContainText('Произносим');
  expect(await keys()).toEqual(shown);
  await lesson.click();
  await expect(page.locator('#curriculumPractice')).toHaveClass(/active/);
  await page.locator('#curriculumPractice .curriculum-toolbar button').first().click();
  await expect(catalog).toHaveClass(/active/);
  expect(await keys()).toEqual(shown); await expect(lesson).toBeFocused();
  await navigate(page, 'grade3Menu');
  await navigate(page, 'grade0SoundsMenu');
  expect(await page.evaluate(() => (window as unknown as App).CorexGrades.current)).toBe(3);
  await page.locator('#grade0SoundsMenu button[data-destination="grade3Menu"]').click();
  await expect(page.locator('#grade3Menu')).toHaveClass(/active/);
  await navigate(page, 'grade0Menu');
  expect(await page.evaluate(() => (window as unknown as App).CorexGrades.current)).toBe(1);
  expect(errors).toEqual([]);
});

test('the choices of a collapsed or inactive menu stay out of keyboard navigation', async ({ page }) => {
  await navigate(page, 'grade2Menu');
  const menu = page.locator('#grade2Menu'), center = menu.locator('.radial-center-btn'), items = menu.locator('.radial-item');
  await expect(menu.locator('.radial-item[tabindex="0"]')).toHaveCount(8);
  await center.focus(); await page.keyboard.press('Enter');
  await expect(center).toHaveAttribute('aria-expanded', 'false');
  expect(await items.evaluateAll(nodes => nodes.every(node => node.getAttribute('tabindex') === '-1' && node.getAttribute('aria-hidden') === 'true'))).toBe(true);
  await page.keyboard.press('Enter');
  await expect(menu.locator('.radial-item[tabindex="0"]')).toHaveCount(8);
  await navigate(page, 'grade3Menu');
  await expect(menu.locator('[tabindex="0"]')).toHaveCount(0);
});

test('every class opens its own modules', async ({ page }) => {
  for (const grade of [2, 3, 4]) {
    await navigate(page, `grade${grade}Menu`);
    const menu = page.locator(`#grade${grade}Menu`);
    const modules = await menu.locator('[data-curriculum-module]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-curriculum-module')!));
    expect(modules.length).toBeGreaterThan(3);
    for (const module of modules) {
      await openModule(page, module, `grade${grade}Menu`);
      expect(await page.locator('#curriculum-lessons .radial-item').count()).toBeGreaterThan(0);
      await page.locator('#curriculumCatalog .curriculum-toolbar button').first().click();
      await expect(menu).toHaveClass(/active/);
    }
  }
});
