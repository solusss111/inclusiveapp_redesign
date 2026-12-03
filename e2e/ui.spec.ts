import { test, expect, type Locator } from './fixtures';

async function expectHittable(control: Locator) {
  // Users can scroll short screens; check the control after bringing it into
  // the usable middle of the viewport, away from persistent navigation.
  await control.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await expect.poll(() => control.evaluate(element => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return box.width > 0 && box.height > 0 && !!hit && element.contains(hit);
  })).toBe(true);
}

const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 847 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
];

for (const viewport of sizes) for (const locale of ['kk', 'ru']) for (const theme of ['light', 'dark']) {
  test(`home ${viewport.width}x${viewport.height} ${locale} ${theme} fits without scrolling`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(({ locale, theme }) => {
      localStorage.setItem('locale', locale);
      localStorage.setItem('theme', theme);
     
    }, { locale, theme });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    const picker = page.locator('#gradePicker');
    const cards = picker.locator('.grade-card');
    await expect(cards).toHaveCount(4);
    // Wait for the cards' entrance; looping ripples and waves are excluded.
    await expect.poll(() => picker.evaluate(element => element.getAnimations({ subtree: true })
      .some(animation => animation.playState === 'running'
        && animation.effect?.getTiming().iterations !== Infinity))).toBe(false);

    const layout = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const navTop = innerHeight;
      const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const cards = Array.from(document.querySelectorAll('#gradePicker .grade-card')).map(card => card.getBoundingClientRect());
      const orb = box('#gradePicker .home-orb'), lead = box('.home-lead'), bar = box('.home-bar');
      return {
        pageScroll: document.documentElement.scrollHeight > innerHeight && getComputedStyle(document.documentElement).overflowY !== 'hidden',
        horizontal: document.documentElement.scrollWidth > innerWidth,
        barFits: Array.from(document.querySelectorAll('.home-bar > *')).every(element => element.getBoundingClientRect().right <= innerWidth),
        inside: cards.every(card => card.left >= 0 && card.right <= innerWidth && card.top >= lead.bottom && card.bottom <= navTop),
        clearOfOrb: cards.every(card => !overlaps(card, orb)),
        clearOfEachOther: cards.every((card, i) => cards.every((other, j) => i === j || !overlaps(card, other))),
        orbInside: orb.top >= bar.bottom && orb.bottom <= navTop,
      };
    });
    expect(layout).toEqual({ pageScroll: false, horizontal: false, barFits: true, inside: true, clearOfOrb: true, clearOfEachOther: true, orbInside: true });
    for (const card of await cards.all()) await expectHittable(card);
    await expectHittable(page.locator('#homeSettingsButton'));
    await expectHittable(page.locator(`#top-lang-btn-${locale === 'kk' ? 'ru' : 'kk'}`));
    await page.screenshot({ path: test.info().outputPath('home.png') });
    expect(errors).toEqual([]);
  });
}

for (const theme of ['light', 'dark']) {
  test(`first frame uses the ${theme} «Видимый звук» page colour`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('theme', theme), theme);
    // Block the app script so the page is checked as it looks before React runs.
    await page.route('**/src/features/practice/main.tsx*', route => route.abort());
    await page.route('**/assets/*.js', route => route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const paint = await page.evaluate(() => ({
      html: getComputedStyle(document.documentElement).backgroundColor,
      body: getComputedStyle(document.body).backgroundColor,
      photo: getComputedStyle(document.body, '::before').backgroundImage,
    }));
    const paper = theme === 'dark' ? 'rgb(17, 26, 61)' : 'rgb(243, 246, 255)';
    expect(paint).toEqual({ html: paper, body: paper, photo: 'none' });
  });
}

test('the old /original/index2.html address opens the grade menu at /', async ({ page }) => {
  await page.goto('/original/index2.html?exercise=repeat-rhythm#x');
  await page.waitForURL(url => url.pathname === '/' && url.search === '?exercise=repeat-rhythm' && url.hash === '#x');
  await page.goto('/original/index2.html');
  await page.waitForURL(url => url.pathname === '/');
  await expect(page.locator('#gradePicker .grade-card')).toHaveCount(4);
});
