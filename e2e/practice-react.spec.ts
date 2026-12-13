import { acceptMistake, acceptPraise, test, expect, leaveHome } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
   
    localStorage.setItem('profileLang', 'kk');
    localStorage.setItem('locale', 'kk');
  });
});

test('home screen shows Edu CoreX, one nav link, settings and four grades in both languages', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');

  const home = page.locator('#levelsScreen .home[data-react-owned="true"]');
  const picker = page.locator('#gradePicker');
  const grades = picker.locator('.grade-card');
  await expect(home).toHaveCount(1);
  await expect(home.locator('.home-brand')).toContainText('Edu CoreX');
  await expect(home.locator('.home-nav a')).toHaveCount(1);
  await expect(home.locator('.home-nav a')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.top-right-controls')).toHaveCount(0);
  await expect(page.locator('.profile-btn')).toHaveCount(0);
  await expect(grades).toHaveCount(4);
  await expect(picker.locator('#gradePickerTitle')).toContainText('Сыныпты');
  await expect(home.locator('h1')).toContainText('Сиқырлы дыбыстар әлемі');
  await expect(grades.first()).toContainText('Дайындық');

  await page.locator('#top-lang-btn-ru').click();
  await expect(page.locator('#top-lang-btn-ru')).toHaveAttribute('aria-pressed', 'true');
  await expect(picker.locator('#gradePickerTitle')).toContainText('Выберите');
  await expect(home.locator('h1')).toContainText('Волшебный мир звуков');
  await expect(grades.first()).toContainText('Подготовка');
  await expect(grades.nth(1)).toContainText('2 класс');

  await page.locator('#top-lang-btn-kk').click();
  await expect(grades.first()).toContainText('Дайындық');
  await expect(grades.nth(1)).toContainText('2-сынып');
  expect(errors).toEqual([]);
});

test('keyboard activation opens a legacy grade and returns to the home screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');

  const firstGrade = page.locator('#gradePicker .grade-card').first();
  await expect(firstGrade).toHaveAttribute('tabindex', '0');
  await firstGrade.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#grade0Menu')).toHaveClass(/active/);
  await expect(page.locator('#levelsScreen')).not.toHaveClass(/active/);
  // The junior class menu has its own bar (class, language, settings) instead of the corner controls.
  await expect(page.locator('.top-right-controls')).toHaveCount(0);
  await expect(page.locator('#grade0Menu #juniorSettingsButton')).toBeVisible();
  await expect(page.locator('#top-lang-btn-kk')).toHaveCount(1);

  const back = page.locator('#grade0Menu > .task-flex-container > .task-content-wrapper > .btn-secondary');
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#levelsScreen')).toHaveClass(/active/);
  await expect(page.locator('#grade0Menu')).not.toHaveClass(/active/);
  await expect(page.locator('#gradePicker')).toHaveCount(1);
  await expect(page.locator('#gradePicker .grade-card')).toHaveCount(4);
  await page.locator('#gradePicker .grade-card').nth(3).focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#grade4Menu')).toHaveClass(/active/);
  expect(errors).toEqual([]);
});

test('reloading mounts one home screen with one set of handlers', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');

  for (let load = 0; load < 3; load++) {
    if (load) await page.reload();
    await expect(page.locator('.home')).toHaveCount(1);
    await expect(page.locator('#gradePicker')).toHaveAttribute('data-react-owned', 'true');
    await expect(page.locator('#gradePicker .grade-card')).toHaveCount(4);
    const settings = page.locator('#homeSettingsButton');
    await settings.click();
    await expect(page.locator('.home-settings-panel')).toHaveCount(1);
    await settings.click();
    await expect(page.locator('.home-settings-panel')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('typed navigation owns showScreen, validates targets and stops audio on leave', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');

  const result = await page.evaluate(() => {
    type Legacy = Window & { showScreen: (id: string) => void; _activeAudios: HTMLAudioElement[] };
    const app = window as unknown as Legacy;
    const audio = new Audio();
    let paused = 0;
    audio.pause = () => { paused++; };
    app._activeAudios.push(audio);

    let reassignment = '';
    try { app.showScreen = () => undefined; } catch (error) { reassignment = (error as Error).message; }
    let unknown = '';
    try { app.showScreen('missingScreen'); } catch (error) { unknown = (error as Error).message; }
    const activeAfterUnknown = document.querySelector('.screen.active')?.id;

    app.showScreen('grade0Menu');
    return {
      paused,
      reassignment,
      unknown,
      activeAfterUnknown,
      active: Array.from(document.querySelectorAll('.screen.active')).map(screen => screen.id),
    };
  });

  expect(result.reassignment).toContain('owned by practice navigation');
  expect(result.unknown).toBe('Unknown practice screen: missingScreen');
  expect(result.activeAfterUnknown).toBe('levelsScreen');
  expect(result.paused).toBeGreaterThan(0);
  expect(result.active).toEqual(['grade0Menu']);
  await expect(page.locator('.home')).toBeHidden();

  await page.evaluate(() => (window as unknown as { showScreen(id: string): void }).showScreen('levelsScreen'));
  await expect(page.locator('#levelsScreen')).toHaveClass(/active/);
  await expect(page.locator('#gradePicker .grade-card').first()).toHaveAttribute('tabindex', '0');
  expect(errors).toEqual([]);
});

test('home screen on a phone has no bottom tab bar and keeps the classes on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 847 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const title = page.locator('.home h1');
  await expect(title).toContainText('Сиқырлы');
  await expect(page.locator('.mobile-bottom-nav, [data-mobile-nav]')).toHaveCount(0);
  // On phones the top bar keeps only the brand and the actions.
  await expect(page.locator('.home-nav')).toBeHidden();
  await page.locator('#top-lang-btn-ru').click();
  await expect(title).toContainText('Волшебный мир звуков');
  const lastCard = await page.locator('#gradePicker .grade-card').last().boundingBox();
  expect(lastCard!.y + lastCard!.height).toBeLessThanOrEqual(847);

  await page.evaluate(() => (window as unknown as { showScreen(id: string): void }).showScreen('grade0Menu'));
  await expect(title).toBeHidden();
  await page.evaluate(() => (window as unknown as { showScreen(id: string): void }).showScreen('levelsScreen'));
  await expect(page.locator('#levelsScreen')).toHaveClass(/active/);
  await expect(title).toBeVisible();
  await page.locator('#top-lang-btn-kk').click();
  await expect(title).toContainText('Сиқырлы');
  expect(errors).toEqual([]);
});

test('home settings keep theme, accessibility and language across reloads', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const settings = page.locator('#homeSettingsButton');
  const theme = page.locator('#theme_toggle_input');
  await settings.click();
  await expect(settings).toHaveAttribute('aria-expanded', 'true');
  // The styled checkbox is visually hidden; activate its visible label.
  await page.locator('label.switch:has(#theme_toggle_input)').click();
  await expect(theme).toBeChecked();
  await expect(page.locator('body')).toHaveClass(/theme-dark/);
  const large = page.getByRole('switch', { name: /Ірі мәтін/ });
  await large.click();
  await expect(large).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveClass(/sv-large-text/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.home-settings-panel')).toHaveCount(0);
  await expect(settings).toBeFocused();

  await page.reload();
  await expect(page.locator('body')).toHaveClass(/theme-dark/);
  await expect(page.locator('html')).toHaveClass(/sv-large-text/);
  await page.locator('#top-lang-btn-ru').click();
  await expect(page.locator('#top-lang-btn-ru')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.home h1')).toContainText('Волшебный');
  await page.locator('#top-lang-btn-kk').click();
  await expect(page.locator('#top-lang-btn-ru')).toHaveAttribute('aria-pressed', 'false');
  await settings.click();
  await expect(theme).toBeChecked();
  await page.locator('label.switch:has(#theme_toggle_input)').click();
  await expect(page.locator('body')).not.toHaveClass(/theme-dark/);
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
  expect(errors).toEqual([]);
});

test('praise and the mistake dialog open one at a time, and there are no coins or profile', async ({ page }) => {
  await page.goto('/');
  await leaveHome(page);
  await expect(page.locator('.top-right-controls .profile-btn, #topProfileImg, #coinCount')).toHaveCount(0);
  await page.evaluate(() => {
    const app = window as unknown as { showReward(next: () => void): void; praised: number };
    app.praised = 0;
    for (let call = 0; call < 2; call++) app.showReward(() => { app.praised++; });
  });
  await acceptPraise(page);
  expect(await page.evaluate(() => (window as unknown as { praised: number }).praised)).toBe(1);
  await page.evaluate(() => (window as unknown as { showWrongAnswer(): void }).showWrongAnswer());
  await acceptMistake(page);
});
