import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const LIVE_FEED = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public', 'live-feed', 'feed.json'), 'utf8'),
);
const LIVE_TITLES = new Set(LIVE_FEED.catalog.map((show) => show.title));

const TINY_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function openVideo(page) {
  await page.goto('/');
  await page.locator('.entry-choice--video').click();
}

test.describe('ZWL 移动端冒烟测试', () => {
  // 这组用例验证离线兜底的演示片库：拦截默认片源快照，强制回退到本地示例视频
  test.beforeEach(async ({ page }) => {
    await page.route('**/live-feed/feed.json', (route) => route.abort());
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
  });

  test('首页：底部分区、三地区标签与下滑自动加载', async ({ page }) => {
    await openVideo(page);

    await expect(page.locator('.nav-item')).toHaveText(['首页', '电影', '分类', '用户']);
    await expect(page.locator('.region-tab')).toHaveText(['韩国剧', '中国剧', '日本剧']);
    await expect(page.locator('.region-tab').first()).toHaveAttribute('aria-selected', 'true');

    const heroCards = page.locator('.hero-card');
    await expect(heroCards).toHaveCount(3);

    const feedCards = page.locator('.section--feed .show-card:not(.skeleton-card)');
    await expect(feedCards).toHaveCount(6);

    const feedTail = page.locator('.feed-tail');
    for (let i = 0; i < 30; i += 1) {
      if (await page.locator('.feed-end').isVisible().catch(() => false)) break;
      await feedTail.scrollIntoViewIfNeeded();
      await page.waitForTimeout(900);
    }
    await expect(page.locator('.feed-end')).toBeVisible();
    const total = await feedCards.count();
    expect(total).toBeGreaterThan(6);
    await expect(page.locator('.feed-end__sub')).toContainText(`已为你加载 ${total} 部韩国剧`);

    await page.locator('.region-tab', { hasText: '中国剧' }).click();
    await expect(page.locator('.region-tab', { hasText: '中国剧' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('.home-lead')).toContainText('华语好剧精选');
    await expect(page.locator('.section--feed')).toHaveAttribute(
      'aria-label',
      /中国剧/,
    );
  });

  test('分类：地区 × 题材筛选、展开全部与清除', async ({ page }) => {
    await openVideo(page);
    await page.locator('.nav-item', { hasText: '分类' }).click();

    await expect(page.locator('.category-page')).toBeVisible();
    const regionChips = page.locator('.chip-scroll[aria-label="按地区筛选"] .chip');
    await expect(regionChips).toHaveText([
      '全部',
      '国产剧',
      '韩剧',
      '日剧',
      '美剧',
      '英剧',
      '其他',
    ]);
    await expect(regionChips.filter({ hasText: '加拿大剧' })).toHaveCount(0);
    await expect(regionChips.filter({ hasText: '巴西剧' })).toHaveCount(0);

    await regionChips.filter({ hasText: /^其他$/ }).click();
    await expect(page.locator('.result-bar__text')).toContainText('其他');
    const otherCount = await page
      .locator('.result-bar__text strong')
      .evaluate((node) => Number(node.textContent));
    expect(otherCount).toBeGreaterThanOrEqual(2);
    await regionChips.filter({ hasText: /^韩剧$/ }).click();
    await page
      .locator('.chip-scroll[aria-label="按题材筛选"] .chip')
      .filter({ hasText: /^爱情片$/ })
      .click();

    await expect(page.locator('.result-bar__text')).toContainText('韩剧 / 爱情片');
    const filteredCount = await page
      .locator('.result-bar__text strong')
      .evaluate((node) => Number(node.textContent));
    expect(filteredCount).toBeGreaterThanOrEqual(2);

    await page.locator('.filter-toggle').click();
    await expect(page.locator('.chip-grid')).toBeVisible();
    await page.locator('.filter-toggle').click();
    await expect(page.locator('.chip-grid')).toHaveCount(0);

    await page.locator('.result-bar .pill-action').click();
    await expect(page.locator('.result-bar__text')).toContainText('部好剧，慢慢挑');
  });

  test('刷新页面或点击换一批会展示不同的电视剧', async ({ page }) => {
    await openVideo(page);
    const snapshot = async () =>
      [
        ...(await page.locator('.hero-card__title').allInnerTexts()),
        ...(await page.locator('.section--feed .show-card__title').allInnerTexts()),
      ].join('|');

    const initial = await snapshot();
    expect(initial.split('|')).toHaveLength(9);

    await page.locator('.home-top .icon-btn--shuffle').click();
    await expect(page.locator('.toast')).toContainText('新剧');
    await expect.poll(snapshot).not.toBe(initial);
    const shuffled = await snapshot();

    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('.entry-choice--video').click();
    await expect.poll(snapshot).not.toBe(shuffled);
  });

  test('点击某部剧会播放它对应的视频', async ({ page }) => {
    await openVideo(page);
    const firstCard = page.locator('.section--feed .show-card').first();
    const title = (await firstCard.locator('.show-card__title').innerText()).trim();
    await firstCard.click();
    await expect(page.locator('.detail-overlay h1')).toHaveText(title);
    await page.locator('.detail-overlay .detail-play').click();
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.readyState >= 2 && !video.paused;
    });
    const played = await page.evaluate(() => {
      const video = document.querySelector('video');
      return { src: video.currentSrc, width: video.videoWidth, height: video.videoHeight };
    });
    expect(played.src).toMatch(/\/videos\/[a-z0-9-]+\.mp4$/);
    expect(played.width).toBeGreaterThan(0);
    expect(played.height).toBeGreaterThan(0);
    await expect(page.locator('.player-topbar__title h1')).toHaveText(title);
  });

  test('搜索、详情与播放器：本地短片可播放并切换控制栏', async ({ page }) => {
    await openVideo(page);
    await page.locator('.home-top .icon-btn--glass').click();
    await expect(page.locator('.search-overlay')).toBeVisible();

    await page.locator('.search-field input').fill('时间');
    await expect(page.locator('.search-count')).toContainText('部');
    await expect(page.locator('.search-count')).toHaveAttribute('data-source', 'local');
    const firstResult = page.locator('.search-result').first();
    await expect(firstResult).toBeVisible();
    const title = (await firstResult.locator('.search-result__head').innerText()).split('\n')[0];
    await firstResult.click();

    const detail = page.locator('.detail-overlay');
    await expect(detail).toBeVisible();
    await expect(detail.locator('h1')).toHaveText(title);
    await expect(detail.locator('.episode-pill').first()).toBeVisible();

    await detail.locator('.detail-play').click();
    await expect(page.locator('.player-wrap, .video-wrap').first()).toBeVisible();
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.readyState >= 2 && !video.paused;
    });
    await expect(page.locator('.player-topbar__title')).toContainText(title);
    await expect(page.locator('.player-topbar__title')).toContainText('演示片源');

    await page.waitForTimeout(3300);
    await expect(page.locator('.video-wrap.show-controls')).toHaveCount(0);
    await page.locator('video').click({ position: { x: 320, y: 40 } });
    await expect(page.locator('.video-wrap.show-controls')).toHaveCount(1);

    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.currentTime > 2.2;
    });
    await page.locator('.player-topbar button[aria-label="返回详情"]').click();
    await expect(page.locator('.detail-overlay')).toBeVisible();
    await expect(page.locator('.detail-play')).toContainText('继续观看');

    await page.locator('.detail-topbar button[aria-label="返回"]').click();
    await expect(page.locator('.detail-overlay')).toHaveCount(0);
    await expect(page.locator('section[aria-label="继续观看"]')).toBeVisible();
  });

  test('视频页：返回主页按钮与可拖动进度条', async ({ page }) => {
    await openVideo(page);
    const homeBack = page.locator('.video-back[aria-label="返回主页"]').first();
    await expect(homeBack).toBeVisible();
    await expect(homeBack).toContainText('返回');
    await homeBack.click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);
    await expect(page.locator('.entry-choice__label')).toHaveText(['视频', '游戏', '记录']);

    await page.locator('.entry-choice--video').click();
    await page.locator('.nav-item', { hasText: '分类' }).click();
    await expect(page.locator('.category-page')).toBeVisible();
    const categoryBack = page.locator('.category-page .video-back[aria-label="返回主页"]');
    await expect(categoryBack).toBeVisible();
    await categoryBack.click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);

    await page.locator('.entry-choice--video').click();
    await page.locator('.section--feed .show-card').first().click();
    await page.locator('.detail-overlay .detail-play').click();
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.readyState >= 2 && !video.paused;
    });
    if ((await page.locator('.video-wrap.show-controls').count()) === 0) {
      await page.locator('video').click({ position: { x: 320, y: 40 } });
      await expect(page.locator('.video-wrap.show-controls')).toHaveCount(1);
    }
    await page.locator('.video-controls .vbtn--play').click();
    await page.waitForFunction(() => document.querySelector('video')?.paused === true);

    const seekWrap = page.locator('.seek-wrap');
    const range = page.locator('.seek-wrap input[type="range"]');
    expect(await seekWrap.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
    expect(await range.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
    const duration = await page.evaluate(() => document.querySelector('video').duration);
    expect(duration).toBeGreaterThan(1);

    // 用鼠标按住滑条从 15% 拖到 65%
    const box = await range.boundingBox();
    expect(box).not.toBeNull();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.15, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.65, y, { steps: 10 });
    await page.mouse.up();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const video = document.querySelector('video');
          return video && video.duration > 0 ? video.currentTime / video.duration : 0;
        }),
      )
      .toBeGreaterThan(0.5);
    const moved = await page.evaluate(() => {
      const video = document.querySelector('video');
      return { currentTime: video.currentTime, duration: video.duration };
    });
    expect(moved.currentTime).toBeGreaterThan(moved.duration * 0.5);
    await expect(page.locator('.video-wrap.show-controls')).toHaveCount(1);
  });

  test('用户：外观设置持久化与数据源添加校验', async ({ page }) => {
    await openVideo(page);
    await page.locator('.nav-item', { hasText: '用户' }).click();

    await page.locator('.segmented[aria-label="外观模式"] .segmented__item', { hasText: '夜览' }).click();
    await expect(page.locator('.app')).toHaveAttribute('data-mode', 'dark');
    const palette = page.locator('.palette-option').nth(1);
    const paletteName = (await palette.locator('strong').innerText()).trim();
    await palette.click();
    await page.locator('.segmented[aria-label="圆角风格"] .segmented__item').nth(2).click();

    await page.reload();
    await page.waitForSelector('.app');
    await page.locator('.entry-choice--video').click();
    await expect(page.locator('.app')).toHaveAttribute('data-mode', 'dark');
    await page.locator('.nav-item', { hasText: '用户' }).click();
    await expect(page.locator('.panel[aria-label="外观与配色"] .panel-head__text')).toContainText(
      `${paletteName} · 夜览`,
    );
    await expect(page.locator('.segmented[aria-label="圆角风格"] .segmented__item.is-active')).toHaveText(
      '利落',
    );

    await page.locator('.add-source-btn').click();
    const sheet = page.locator('.sheet');
    await expect(sheet).toBeVisible();
    const fields = sheet.locator('.field input');
    await fields.nth(0).fill('示例 JSON 片单');
    await fields.nth(1).fill('/missing-feed.json');
    await sheet.locator('.source-submit').click();
    // 预览服务的 SPA 回退会把不存在的路径返回为 HTML，应提示“不是 JSON 片单”
    await expect(sheet.locator('.form-error')).toContainText('网页');

    await fields.nth(1).fill('/demo-feed.json');
    await sheet.locator('.source-submit').click();
    await expect(page.locator('.sheet')).toHaveCount(0);
    const row = page.locator('.source-row--custom', { hasText: '示例 JSON 片单' });
    await expect(row).toBeVisible();
    await expect(row.locator('.source-row__status')).toContainText(/JSON 片单 · \d+ 部内容/);

    await page.locator('.nav-item', { hasText: '首页' }).click();
    const external = page.locator('section[aria-label="来自我的片源"]');
    await expect(external).toBeVisible();
    expect(await external.locator('.show-card').count()).toBeGreaterThan(0);
  });
});

test.describe('ZWL 默认片源（多源电视剧聚合）', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
  });
  const SOURCE_NAMES = LIVE_FEED.sources.map((source) => source.name);
  const SOURCE_PATTERN = new RegExp(SOURCE_NAMES.join('|'));

  test('首页展示接口真实电视剧，详情与播放器使用接口选集', async ({ page }) => {
    await openVideo(page);
    await expect(page.locator('.hero-card')).toHaveCount(3);

    const heroTitles = await page.locator('.hero-card__title').allInnerTexts();
    expect(heroTitles).toHaveLength(3);
    heroTitles.forEach((title) => expect(LIVE_TITLES.has(title.trim())).toBe(true));

    const feedCards = page.locator('.section--feed .show-card:not(.skeleton-card)');
    await expect(feedCards).toHaveCount(6);
    const feedTitles = await page.locator('.section--feed .show-card__title').allInnerTexts();
    feedTitles.forEach((title) => expect(LIVE_TITLES.has(title.trim())).toBe(true));

    const firstCard = feedCards.first();
    const title = (await firstCard.locator('.show-card__title').innerText()).trim();
    await firstCard.click();

    const detail = page.locator('.detail-overlay');
    await expect(detail.locator('h1')).toHaveText(title);
    await expect(detail.locator('.detail-source-note')).toContainText('片源来自');
    await expect(detail.locator('.detail-source-note')).toContainText(SOURCE_PATTERN);
    expect(await detail.locator('.episode-pill').count()).toBeGreaterThan(0);
    await expect(detail.locator('.detail-section__head').first()).not.toContainText('演示片源');

    await detail.locator('.detail-play').click();
    await expect(page.locator('.player-wrap, .video-wrap').first()).toBeVisible();
    await expect(page.locator('.player-topbar__title')).toContainText(title);
    await expect(page.locator('.player-topbar__title')).toContainText(SOURCE_PATTERN);
    await expect(page.locator('video')).toHaveCount(1);

    // 播放页展示相关题材的视频，点击即可切换到相关剧集
    const related = page.locator('.player-related');
    await expect(related).toBeVisible();
    await expect(related.locator('h3')).toHaveText('相关题材的视频');
    const relatedCards = related.locator('.related-card');
    await expect(relatedCards.first()).toBeVisible();
    expect(await relatedCards.count()).toBeGreaterThan(0);
    const relatedTitle = (await relatedCards.first().locator('.show-card__title').innerText()).trim();
    await relatedCards.first().click();
    await expect(page.locator('.player-topbar__title h1')).toHaveText(relatedTitle);
  });

  test('默认片源的首页换一批与刷新都会展示不同电视剧', async ({ page }) => {
    await openVideo(page);
    await expect(page.locator('.hero-card')).toHaveCount(3);
    const snapshot = async () =>
      [
        ...(await page.locator('.hero-card__title').allInnerTexts()),
        ...(await page.locator('.section--feed .show-card__title').allInnerTexts()),
      ].join('|');

    const initial = await snapshot();
    await page.locator('.home-top .icon-btn--shuffle').click();
    await expect(page.locator('.toast')).toContainText('新剧');
    await expect.poll(snapshot).not.toBe(initial);
    const shuffled = await snapshot();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('.entry-choice--video').click();
    await expect(page.locator('.hero-card')).toHaveCount(3);
    await expect.poll(snapshot).not.toBe(shuffled);
  });

  test('用户页数据源面板显示默认多源片源与数量', async ({ page }) => {
    await openVideo(page);
    await page.locator('.nav-item', { hasText: '用户' }).click();
    const builtinRow = page.locator('.panel[aria-label="数据源管理"] .source-row').first();
    await expect(builtinRow).toContainText(LIVE_FEED.source);
    await expect(builtinRow).toContainText(`${LIVE_FEED.sources.length} 个接口`);
    await expect(builtinRow).toContainText(`${LIVE_FEED.catalog.length} 部电视剧`);
  });
});

test.describe('ZWL 播放失败自动切换备用片源', () => {
  test('主线路失败时不显示错误，自动切换到备用线路播放成功', async ({ page }) => {
    const videoBuffer = fs.readFileSync(
      path.resolve(process.cwd(), 'public', 'videos', 'flower.mp4'),
    );
    const makeShow = (id, title, source, sourceName, episodes, alternates) => ({
      id,
      title,
      subtitle: '',
      region: 'kr',
      regionLabel: '韩剧',
      tags: ['韩剧', '爱情片'],
      moods: ['爱情'],
      year: 2026,
      episodesCount: 1,
      rating: 8.5,
      synopsis: '用于测试播放失败自动切换备用片源。',
      source,
      sourceName,
      episodes,
      ...(alternates ? { alternates } : {}),
    });
    const feed = {
      source: '测试主源',
      api: 'https://main.test/api.php/provide/vod/',
      sources: [
        { id: 'main', name: '测试主源', api: 'https://main.test/api.php/provide/vod/', count: 1 },
        { id: 'alt', name: '测试备用源', api: 'https://alt.test/api.php/provide/vod/', count: 1 },
      ],
      updatedAt: new Date().toISOString(),
      regions: { kr: [], cn: [], jp: [] },
      catalog: [
        makeShow(
          'test-main',
          '备用线路测试剧',
          'main',
          '测试主源',
          [{ name: '第1集', url: 'https://media.test/bad.mp4' }],
          [
            {
              source: 'alt',
              sourceName: '测试备用源',
              episodes: [{ name: '第1集', url: 'https://media.test/good.mp4' }],
            },
          ],
        ),
        ...Array.from({ length: 5 }, (_, index) =>
          makeShow(
            `fill-${index + 1}`,
            `同题材填充剧${index + 1}`,
            'main',
            '测试主源',
            [{ name: '第1集', url: 'https://media.test/good.mp4' }],
          ),
        ),
      ],
    };
    await page.route('**/live-feed/feed.json', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(feed),
      }),
    );
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
    await page.route('**/media.test/bad.mp4', (route) => route.abort());
    await page.route('**/media.test/good.mp4', (route) =>
      route.fulfill({ status: 200, contentType: 'video/mp4', body: videoBuffer }),
    );

    await openVideo(page);
    await page.locator('.home-top .icon-btn--glass').click();
    await page.locator('.search-field input').fill('备用线路测试剧');
    await page.locator('.search-result').first().click();
    await page.locator('.detail-overlay .detail-play').click();

    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.readyState >= 2 && !video.paused;
    });
    const played = await page.evaluate(() => {
      const video = document.querySelector('video');
      return { src: video.currentSrc, hasError: Boolean(video.error) };
    });
    expect(played.src).toContain('good.mp4');
    expect(played.hasError).toBe(false);
    await expect(page.locator('.video-error')).toHaveCount(0);
    await expect(page.locator('.player-topbar__title')).toContainText('测试备用源');
    await expect(page.locator('.player-topbar__title')).toContainText('备用线路');
    await expect(page.locator('.video-source-tag')).toContainText('测试备用源');
    await expect(page.locator('.player-related .related-card').first()).toBeVisible();
  });
});

test.describe('ZWL 视频搜索直连妖狐影视接口', () => {
  test('输入剧名直接搜索接口内容，点击结果获取选集进入详情与播放', async ({ page }) => {
    const requests = [];
    await page.route('**/api.yaohud.cn/api/v5/yingshi**', async (route) => {
      const url = new URL(route.request().url());
      const params = {
        key: url.searchParams.get('key') || '',
        msg: url.searchParams.get('msg') || '',
        source: url.searchParams.get('source') || '',
        n: url.searchParams.get('n') || '',
      };
      requests.push(params);
      if (params.n) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            msg: '解析成功',
            data: {
              source: { id: 1, name: '鸿牛影视' },
              n: Number(params.n),
              id: 90305,
              name: '庆余年 第二季',
              subtitle: 'JOY OF LIFE II',
              pic: 'https://img.test/qyn.jpg',
              year: '2024',
              area: '中国大陆',
              language: '国语',
              remarks: '全36集',
              douban_score: '8.5',
              type: '国产剧',
              class: '剧情 古装',
              intro: '范闲重回京都，再掀风云。',
              episodes: [
                { title: '第01集', url: 'https://cdn.test/1.m3u8' },
                { title: '第02集', url: 'https://cdn.test/2.m3u8' },
              ],
            },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          msg: 'success',
          data: {
            source: { id: 1, name: '鸿牛影视' },
            total: 2,
            page: 1,
            list: [
              {
                n: 1,
                id: 90305,
                name: '庆余年 第二季',
                type: '国产剧',
                area: '中国大陆',
                year: '2024',
                remarks: '全36集',
                pic: 'https://img.test/qyn.jpg',
              },
              {
                n: 2,
                id: 2001,
                name: '庆余年综艺专场',
                type: '大陆综艺',
                area: '中国大陆',
              },
            ],
          },
        }),
      });
    });
    await page.route('**/img.test/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: Buffer.from(TINY_PNG, 'base64'),
      }),
    );

    await openVideo(page);
    await page.locator('.home-top .icon-btn--glass').click();
    await expect(page.locator('.search-overlay')).toBeVisible();
    await page.locator('.search-field input').fill('庆余年');

    await expect(page.locator('.search-count')).toContainText('妖狐影视接口找到');
    await expect(page.locator('.search-count')).toHaveAttribute('data-source', 'yaohud');
    const results = page.locator('.search-result');
    await expect(results).toHaveCount(1);
    await expect(results.first()).toContainText('庆余年 第二季');
    await expect(results.first()).toContainText('国产剧');
    await expect(page.locator('.search-overlay')).not.toContainText('庆余年综艺专场');

    await expect.poll(() => requests.some((item) => !item.n)).toBe(true);
    expect(requests.find((item) => !item.n)).toMatchObject({
      key: 'uRedDLPCaHqLgMYazRe',
      msg: '庆余年',
      source: '1',
    });
    expect(requests.every((item) => item.key === 'uRedDLPCaHqLgMYazRe')).toBe(true);

    await results.first().click();
    const detail = page.locator('.detail-overlay');
    await expect(detail).toBeVisible();
    await expect(detail.locator('h1')).toHaveText('庆余年 第二季');
    await expect(detail.locator('.meta-pill--accent')).toHaveText('国产剧');
    await expect(detail.locator('.detail-source-note')).toContainText('妖狐影视');
    await expect(detail.locator('.episode-pill')).toHaveCount(2);
    await expect(detail.locator('.detail-section__head span').first()).toContainText('共 2 集');
    await expect
      .poll(() => requests.some((item) => item.n === '1' && item.msg === '庆余年'))
      .toBe(true);

    await detail.locator('.detail-play').click();
    await expect(page.locator('.player-topbar__title')).toContainText('庆余年 第二季');
    await expect(page.locator('.player-topbar__title')).toContainText('妖狐影视');
  });
});

test.describe('ZWL 电影按键与电影片库', () => {
  test('底部「电影」按键进入电影片库，可按题材筛选并打开详情播放', async ({ page }) => {
    const videoBuffer = fs.readFileSync(
      path.resolve(process.cwd(), 'public', 'videos', 'flower.mp4'),
    );
    const moviesPayload = {
      source: '多源电影',
      updatedAt: '2026-12-29T00:00:00.000Z',
      sources: [{ id: 'movie-test', name: '测试电影源', api: 'https://movie.test/api.php', count: 2 }],
      movies: [
        {
          id: 'movie-test-1',
          title: '星际电影测试',
          subtitle: 'MOVIE ONE',
          region: 'movie',
          regionLabel: '电影',
          tags: ['电影', '科幻片', '动作片'],
          moods: ['科幻'],
          year: 2026,
          episodesCount: 1,
          rating: 8.8,
          synopsis: '电影测试简介一。',
          source: 'movie-test',
          sourceName: '测试电影源',
          episodes: [{ name: '正片', url: 'https://media.test/movie-one.mp4' }],
        },
        {
          id: 'movie-test-2',
          title: '都市喜剧测试',
          subtitle: 'MOVIE TWO',
          region: 'movie',
          regionLabel: '电影',
          tags: ['电影', '喜剧片'],
          moods: ['喜剧'],
          year: 2025,
          episodesCount: 1,
          rating: 8.1,
          synopsis: '电影测试简介二。',
          source: 'movie-test',
          sourceName: '测试电影源',
          episodes: [{ name: '正片', url: 'https://media.test/movie-one.mp4' }],
        },
      ],
    };
    await page.route('**/live-feed/feed.json', (route) => route.abort());
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
    await page.route('**/live-movies/movies.json', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(moviesPayload),
      }),
    );
    await page.route('**/media.test/movie-one.mp4', (route) =>
      route.fulfill({ status: 200, contentType: 'video/mp4', body: videoBuffer }),
    );

    await openVideo(page);
    await page.locator('.nav-item', { hasText: '电影' }).click();

    const moviePage = page.locator('.movie-page');
    await expect(moviePage).toBeVisible();
    await expect(moviePage.locator('h1')).toHaveText('电影');
    await expect(moviePage.locator('.show-card')).toHaveCount(2);
    await expect(moviePage.locator('.page-head__stats')).toContainText('2 部电影');
    await expect(moviePage.locator('.result-bar__text')).toContainText('部好电影');

    await moviePage.locator('.chip', { hasText: '科幻片' }).click();
    await expect(moviePage.locator('.show-card')).toHaveCount(1);
    await expect(moviePage.locator('.show-card__title')).toHaveText('星际电影测试');
    await expect(moviePage.locator('.result-bar__text')).toContainText('科幻片');

    await moviePage.locator('.show-card').first().click();
    const detail = page.locator('.detail-overlay');
    await expect(detail).toBeVisible();
    await expect(detail.locator('h1')).toHaveText('星际电影测试');
    await expect(detail.locator('.meta-pill--accent')).toHaveText('电影');
    await expect(detail.locator('.detail-source-note')).toContainText('测试电影源');

    await detail.locator('.detail-play').click();
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.readyState >= 2 && !video.paused;
    });
    await expect(page.locator('.player-topbar__title')).toContainText('星际电影测试');

    await page.locator('.player-topbar button[aria-label="返回详情"]').click();
    await detail.locator('.detail-topbar button[aria-label="返回"]').click();
    await moviePage.locator('.video-back').click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);
  });
});
