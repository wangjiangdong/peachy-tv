import { test, expect } from '@playwright/test';

test.use({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  isMobile: false,
  hasTouch: false,
});

test.describe('ZWL 笔记本宽屏布局', () => {
  async function openVideo(page) {
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--video').click();
  }

  test('首页宽屏：头部单行、五列网格与悬浮导航', async ({ page }) => {
    await openVideo(page);
    await page.locator('.home-header').waitFor();
    await expect(page.locator('.hero-card')).toHaveCount(3);

    const positions = await page.evaluate(() => {
      const selectors = ['.home-top .brand', '.home-header .region-tabs', '.home-top__actions'];
      return selectors.map((selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return { x: rect.x, width: rect.width, centerY: rect.y + rect.height / 2 };
      });
    });
    expect(Math.abs(positions[0].centerY - positions[1].centerY)).toBeLessThan(12);
    expect(Math.abs(positions[1].centerY - positions[2].centerY)).toBeLessThan(12);
    expect(positions[0].x).toBeLessThan(positions[1].x);
    expect(positions[1].x).toBeLessThan(positions[2].x);

    await expect(page.locator('.hero-card')).toHaveCount(3);
    const heroWidth = await page
      .locator('.hero-card')
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(heroWidth).toBeGreaterThan(500);
    expect(heroWidth).toBeLessThan(680);

    const grid = page.locator('.section--feed .show-grid');
    const columnCount = await grid.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
    );
    expect(columnCount).toBe(5);

    const appWidth = await page.locator('.app').evaluate((el) => el.getBoundingClientRect().width);
    expect(appWidth).toBeGreaterThan(1200);
    const navWidth = await page
      .locator('.bottom-nav')
      .evaluate((el) => Math.round(el.getBoundingClientRect().width));
    expect(navWidth).toBe(360);
  });

  test('宽屏下详情、搜索为居中对话框，用户页为双列', async ({ page }) => {
    await openVideo(page);

    await page.locator('.section[aria-label="本周心动榜"] .show-card').first().click();
    const detail = page.locator('.detail-overlay');
    await expect(detail).toBeVisible();
    await expect(detail).toHaveCSS('width', '940px');
    await expect(detail).toHaveCSS('border-radius', '30px');
    await detail.locator('.detail-topbar button[aria-label="返回"]').click();
    await expect(detail).toHaveCount(0);

    await page.locator('.home-top .icon-btn--glass').click();
    const search = page.locator('.search-overlay');
    await expect(search).toBeVisible();
    await expect(search).toHaveCSS('width', '780px');
    await expect(search).toHaveCSS('border-radius', '30px');
    await page.locator('.search-top .icon-btn').click();

    await page.locator('.nav-item', { hasText: '用户' }).click();
    const columns = await page
      .locator('.profile-columns')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(2);

    const mainPanel = await page.locator('.panel[aria-label="外观与配色"]').boundingBox();
    const sidePanel = await page.locator('.panel[aria-label="数据源管理"]').boundingBox();
    expect(sidePanel.x).toBeGreaterThan(mainPanel.x + mainPanel.width - 10);
  });
});
