import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

async function readDbRecords(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('peachy-tv-db');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('records')) {
            db.close();
            resolve([]);
            return;
          }
          const tx = db.transaction('records', 'readonly');
          const getAll = tx.objectStore('records').getAll();
          getAll.onsuccess = () => {
            db.close();
            resolve(getAll.result);
          };
          getAll.onerror = () => reject(getAll.error);
        };
      }),
  );
}

async function readDbInfo(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('peachy-tv-db');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const info = {
            version: db.version,
            stores: Array.from(db.objectStoreNames),
            indexes: [],
          };
          if (db.objectStoreNames.contains('records')) {
            const tx = db.transaction('records', 'readonly');
            info.indexes = Array.from(tx.objectStore('records').indexNames);
          }
          db.close();
          resolve(info);
        };
      }),
  );
}

function makeWav(seconds = 15, rate = 8000) {
  const samples = rate * seconds;
  const buffer = Buffer.alloc(44 + samples);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples, 40);
  for (let i = 0; i < samples; i += 1) {
    buffer[44 + i] = 128 + Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12);
  }
  return buffer;
}

async function expectNoMailUi(page) {
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(
    page.locator('.record-channel, .record-mailto, .record-activation, .record-channel-pill'),
  ).toHaveCount(0);
  const text = await page.locator('body').innerText();
  expect(text).not.toContain('15736514172@163.com');
  expect(text).not.toContain('发送邮件');
  expect(text).not.toContain('FormSubmit');
  expect(text).not.toContain('Web3Forms');
}

async function expectNoDbUi(page) {
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/数据库|IndexedDB|peachy-tv-db|存入数据库/i);
  await expect(page.locator('.record-db-chip, .record-db-pill, .record-sent__db')).toHaveCount(0);
}

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function mockAcgImage(page, imageUrl = 'https://img.test/acg-figure.png') {
  const calls = [];
  await page.route('**/api.yaohud.cn/api/acg/**', async (route) => {
    const url = new URL(route.request().url());
    calls.push({ key: url.searchParams.get('key') || '', t: url.searchParams.get('t') || '' });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        msg: '请求成功',
        data: {
          base_api_url: 'https://img.test/acg-random.php',
          image_url: imageUrl,
          expire_seconds: 180,
        },
      }),
    });
  });
  await page.route('**/img.test/acg-figure.png', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG }),
  );
  return calls;
}

async function mockYaohudMusic(page, wav, options = {}) {
  const calls = [];
  const catalog = {
    kg: {
      '二次元': [
        { n: 1, name: '二次元心动', singer: '初音未来', album: '次元恋歌', image: 'https://img.test/anime.jpg' },
        { n: 2, name: '星光恋曲', singer: '洛天依', album: '星光', image: 'https://img.test/star.jpg' },
      ],
      '可爱': [
        { n: 1, name: '草莓棉花糖', singer: '甜心少女', album: '糖果屋' },
        { n: 2, name: '可爱也没关系', singer: '糖糖', album: '甜心' },
      ],
      '甜歌': [
        { n: 1, name: '有点甜', singer: '汪苏泷、BY2', album: '万有引力' },
        { n: 2, name: '圈住你', singer: '一口甜', album: '甜歌' },
      ],
      '古风': [{ n: 1, name: '牵丝戏', singer: '银临、Aki阿杰', album: '古风' }],
      '治愈': [{ n: 1, name: '小幸运', singer: '田馥甄', album: '我的少女时代' }],
      '日语': [{ n: 1, name: '群青', singer: 'YOASOBI', album: '群青' }],
      '周杰伦': [
        { n: 1, name: '晴天', singer: '周杰伦', album: '叶惠美' },
        { n: 2, name: '稻香', singer: '周杰伦', album: '魔杰座' },
        { n: 3, name: '青花瓷', singer: '周杰伦', album: '我很忙' },
      ],
      '热歌榜': [
        { n: 1, name: '偏爱', singer: '张芸京', album: '破天荒' },
        { n: 2, name: '晴天', singer: '周杰伦', album: '叶惠美' },
        { n: 3, name: '孤勇者', singer: '陈奕迅', album: '孤勇者' },
      ],
    },
    tidal: {
      '热歌榜': [
        { n: 1, name: '热爱105°C的你', singer: '阿肆', album: '热爱105°C的你' },
        { n: 2, name: '晴天', singer: '周杰伦', album: '叶惠美' },
        { n: 3, name: '四季予你', singer: '程響', album: '四季予你' },
      ],
    },
  };
  if (options.charts) {
    ['飙升榜', '新歌榜', '流行榜'].forEach((chart) => {
      ['kg', 'tidal'].forEach((source) => {
        catalog[source][chart] = Array.from({ length: 12 }, (_, index) => ({
          n: index + 1,
          name: `${chart}${index + 1}`,
          singer: `${source === 'kg' ? '酷狗' : 'Tidal'}歌手·${chart}`,
          album: chart,
        }));
      });
    });
  }
  await page.route('**/audio.test/tone.wav', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/wav', body: wav }),
  );
  await page.route('**/api.yaohud.cn/api/music/**', async (route) => {
    const url = new URL(route.request().url());
    const source = url.pathname.endsWith('/tidal') ? 'tidal' : 'kg';
    const msg = url.searchParams.get('msg') || '';
    const n = Number(url.searchParams.get('n') || 0);
    const key = url.searchParams.get('key') || '';
    calls.push({ source, msg, n, key });
    if (!key) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 403, msg: '请求密钥KEY不正确！', data: null }),
      });
      return;
    }
    const list = catalog[source]?.[msg] || [];
    if (n > 0) {
      const song = list[n - 1] || { name: msg, singer: '测试歌手', album: '' };
      const cover = song.image || 'https://img.test/cover.jpg';
      const data =
        source === 'kg'
          ? {
              n: String(n),
              name: song.name,
              singer: song.singer,
              cover,
              play_url: 'https://audio.test/tone.wav',
              duration: 30,
            }
          : {
              name: song.name,
              singer: song.singer,
              pic: cover,
              url: 'https://audio.test/tone.wav',
            };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, msg: '请求成功', data }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 200,
        msg: '请求成功',
        data: { name: msg, songs: list },
      }),
    });
  });
  return calls;
}

test.describe('ZWL 入口选择、音乐播放器与方言记录', () => {
  test('启动先出现粉蓝渐变圆形选择页，ZWL 连笔字标与三个入口可用', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/ZWL/);
    await expect(page.locator('.entry-choice')).toHaveCount(3);
    await expect(page.locator('.entry-choice__label')).toHaveText(['视频', '游戏', '记录']);
    await expect(page.locator('.entry-choice--game .entry-choice__desc')).toContainText('音乐播放器');
    await expect(page.locator('.entry-choice--record .entry-choice__desc')).toContainText('恶魔娘');

    const logo = page.locator('.entry-brand__logo');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('role', 'img');
    await expect(logo).toHaveAttribute('aria-label', 'ZWL');
    await expect(logo.locator('path.zwl-logo__stroke')).toHaveCount(1);
    expect(await logo.locator('path.zwl-logo__stroke').getAttribute('stroke')).toContain('url(');
    await expect(page.locator('.entry-brand__tag')).toContainText('把心动装进口袋');

    const radius = await page
      .locator('.entry-choice__orb')
      .first()
      .evaluate((el) => getComputedStyle(el).borderRadius);
    expect(radius).toBe('50%');
    const background = await page
      .locator('.entry-choice--video .entry-choice__orb')
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(background).toContain('gradient');

    await page.locator('.entry-choice--video').click();
    await expect(page.locator('.nav-item')).toHaveText(['首页', '电影', '分类', '用户']);
    const brandLogo = page.locator('.home-top .brand__logo');
    await expect(brandLogo).toBeVisible();
    await expect(brandLogo).toHaveAttribute('aria-label', 'ZWL');
    await expect(page.locator('.home-top .brand')).toHaveAttribute('aria-label', 'ZWL');
  });

  test('音乐播放器：二次元界面、标签推荐、TOP 热歌榜、收藏、搜索与播放', async ({ page }) => {
    const wav = makeWav(20);
    const calls = await mockYaohudMusic(page, wav);
    await page.goto('/');
    await page.locator('.entry-choice--game').click();

    const card = page.locator('[data-testid="music-card"]');
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-status', 'idle');
    await expect(page.locator('.music-hero')).toBeVisible();
    await expect(page.locator('.music-hero')).toContainText('次元音乐盒');
    await expect(page.locator('.music-hero__art')).toBeVisible();
    // 头图固定为本地原创插画，不再随接口切换而变化
    await expect(page.locator('.music-hero__art')).toHaveJSProperty('tagName', 'svg');
    await expect(page.locator('img.music-hero__photo')).toHaveCount(0);
    await expect(page.locator('.music-hero__pills')).toContainText('标签推荐');
    await expect(page.locator('.music-hero__pills')).toContainText('TOP 热歌榜');
    await expect(page.locator('.music-hero__pills')).toContainText('心动收藏');
    await expect(page.locator('.game-brand__logo')).toBeVisible();
    await expect(page.locator('.music-chip')).toContainText('音乐');
    await expect(page.locator('.music-bar')).toHaveCount(0);
    await expect(page.locator('.game-nav')).toHaveCount(0);
    await expect(page.locator('.music-tabs [role="tab"]')).toHaveCount(3);
    await expect(page.locator('.music-tab.is-active')).toContainText('推荐');

    // 推荐页：默认按二次元 / 可爱标签推送
    const recPanel = page.locator('[data-testid="music-panel-recommend"]');
    await expect(recPanel.locator('[data-testid="music-song"]')).toHaveCount(4);
    await expect(recPanel.locator('.music-song').first()).toContainText('二次元心动');
    await expect(recPanel.locator('.music-panel__sub')).toContainText('#二次元');
    await expect(recPanel.locator('.music-panel__sub')).toContainText('#可爱');
    await expect(recPanel.locator('.music-panel__hint')).toContainText('播放几首歌后');

    // 播放推荐第一首，记录历史与标签后推荐自动刷新
    await recPanel.locator('[data-testid="music-song"]').first().locator('.music-song__main').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(card).toHaveAttribute('data-source', 'online');
    await expect(page.locator('[data-testid="music-title"]')).toContainText('二次元心动');
    await expect(page.locator('.mp-source')).toContainText('在线播放');
    await expect(page.locator('.mp-cover__disc')).toHaveClass(/is-spinning/);
    await expect(page.locator('[data-testid="music-play"]')).toHaveAttribute('aria-label', '暂停');

    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'paused');
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');

    await expect
      .poll(async () =>
        page.evaluate(() => JSON.parse(localStorage.getItem('peachy.v1.music') || '{}').history?.[0]?.title),
      )
      .toBe('二次元心动');
    const storedHistory = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('peachy.v1.music') || '{}'),
    );
    expect(storedHistory.history[0].tags).toContain('anime');
    await expect(recPanel.locator('.music-panel__sub')).toContainText('根据最近在听《二次元心动》');
    await expect(recPanel.locator('.music-panel__hint')).toContainText('最近听过：二次元心动');
    await expect(recPanel.locator('[data-testid="music-song"]')).not.toHaveCount(0);

    // 收藏：点推荐列表的小爱心，收藏页出现并可以播放、取消收藏
    const favSongTitle = await recPanel
      .locator('[data-testid="music-song"] .music-song__text strong')
      .first()
      .innerText();
    await recPanel.locator('[data-testid="music-song"] .music-fav').first().click();
    await expect(page.locator('.music-tab[data-tab="favorites"]')).toContainText('1');
    await page.locator('.music-tab[data-tab="favorites"]').click();
    const favPanel = page.locator('[data-testid="music-panel-favorites"]');
    await expect(favPanel).toBeVisible();
    await expect(favPanel.locator('[data-testid="music-song"]')).toHaveCount(1);
    await expect(favPanel).toContainText(favSongTitle);
    const storedFavorites = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('peachy.v1.music') || '{}').favorites,
    );
    expect(storedFavorites).toHaveLength(1);
    expect(storedFavorites[0].title).toBe(favSongTitle);

    await favPanel.locator('.music-song__main').first().click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(page.locator('[data-testid="music-title"]')).toContainText(favSongTitle);
    await favPanel.locator('.music-fav').first().click();
    await expect(page.locator('.music-fav-empty')).toContainText('还没有收藏的歌曲');
    await expect(favPanel.locator('[data-testid="music-song"]')).toHaveCount(0);

    // TOP 排行榜：酷狗与 Tidal 热歌榜合并去重排名
    await page.locator('.music-tab[data-tab="top"]').click();
    const topPanel = page.locator('[data-testid="music-panel-top"]');
    await expect(topPanel.locator('[data-testid="music-song"]')).toHaveCount(5);
    await expect(topPanel.locator('.music-panel__sub')).toContainText('酷狗 × Tidal');
    const topFirst = topPanel.locator('[data-testid="music-song"]').first();
    await expect(topFirst).toContainText('偏爱');
    await expect(topFirst.locator('.music-song__rank')).toHaveText('1');
    const topTidal = topPanel.locator('[data-testid="music-song"]').nth(1);
    await expect(topTidal).toContainText('热爱105°C的你');
    await expect(topTidal).toHaveAttribute('data-source', 'tidal');
    await topTidal.locator('.music-song__main').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(page.locator('[data-testid="music-title"]')).toContainText('热爱105°C的你');

    // 搜索歌曲与快捷搜索
    await page.locator('.music-tab[data-tab="recommend"]').click();
    await page.locator('#music-search-input').fill('周杰伦');
    await page.locator('.music-search__btn').click();
    const searchResult = page.locator('.music-search-result');
    await expect(searchResult).toBeVisible();
    await expect(searchResult.locator('[data-testid="music-song"]')).toHaveCount(3);
    await expect(searchResult).toContainText('晴天');
    await searchResult.locator('[data-testid="music-song"]').first().locator('.music-song__main').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(page.locator('[data-testid="music-title"]')).toContainText('晴天');

    await page.locator('.music-quick__chip', { hasText: '古风' }).click();
    await expect(searchResult).toContainText('牵丝戏');
    await searchResult.locator('.music-link-btn').click();
    await expect(searchResult).toHaveCount(0);

    expect(calls.some((call) => call.msg === '热歌榜' && call.source === 'kg')).toBe(true);
    expect(calls.some((call) => call.msg === '热歌榜' && call.source === 'tidal')).toBe(true);
    expect(calls.some((call) => call.msg === '二次元')).toBe(true);
    expect(calls.some((call) => call.source === 'tidal' && call.n === 1)).toBe(true);
    expect(calls.every((call) => call.key === 'uRedDLPCaHqLgMYazRe')).toBe(true);
  });

  test('TOP 排行榜下滑分页加载，最多展示到第 50 名后不再更新', async ({ page }) => {
    const wav = makeWav(20);
    await mockYaohudMusic(page, wav, { charts: true });
    await page.goto('/');
    await page.locator('.entry-choice--game').click();

    await page.locator('.music-tab[data-tab="top"]').click();
    const topPanel = page.locator('[data-testid="music-panel-top"]');
    await expect(topPanel.locator('.music-panel__sub')).toContainText('酷狗 × Tidal');
    await expect(topPanel.locator('.music-panel__sub')).toContainText('最多展示前 50 名');

    const songs = topPanel.locator('[data-testid="music-song"]');
    const initialCount = await songs.count();
    expect(initialCount).toBeGreaterThan(0);
    expect(initialCount).toBeLessThan(50);

    // 往下滑到底触发加载更多，排行榜逐步增加
    await topPanel.locator('[data-testid="music-top-more"]').scrollIntoViewIfNeeded();
    await expect
      .poll(async () => songs.count(), { timeout: 20000 })
      .toBeGreaterThan(initialCount);

    for (let round = 0; round < 12; round += 1) {
      const count = await songs.count();
      if (count >= 50) break;
      await topPanel.locator('[data-testid="music-top-more"]').scrollIntoViewIfNeeded();
      await expect
        .poll(async () => songs.count(), { timeout: 10000 })
        .toBeGreaterThan(count);
    }

    await expect(songs).toHaveCount(50);
    await expect(topPanel.locator('[data-testid="music-top-more-done"]')).toContainText('前 50 名');
    const lastSong = songs.last();
    await expect(lastSong.locator('.music-song__rank')).toHaveText('50');

    // 继续下滑也不会超过第 50 名
    await topPanel.locator('[data-testid="music-top-more"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(songs).toHaveCount(50);
  });

  test('音乐播放器：接口不可用时回退每周快照与本地旋律、收藏持久化与音量记忆', async ({ page }) => {
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--game').click();

    const card = page.locator('[data-testid="music-card"]');
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-status', 'idle');
    await expect(page.locator('.music-hero')).toBeVisible();
    // 接口不可用时，推荐与 TOP 榜单回退到每周自动刷新的音乐快照
    const recPanel = page.locator('[data-testid="music-panel-recommend"]');
    await expect(recPanel.locator('.music-panel__sub')).toContainText('每周快照');
    await expect(recPanel.locator('[data-testid="music-song"]')).not.toHaveCount(0);
    const firstSongTitle = (
      await recPanel
        .locator('[data-testid="music-song"] .music-song__text strong')
        .first()
        .innerText()
    ).trim();
    expect(firstSongTitle.length).toBeGreaterThan(0);

    await page.locator('.music-tab[data-tab="top"]').click();
    const topPanel = page.locator('[data-testid="music-panel-top"]');
    await expect(topPanel.locator('.music-panel__sub')).toContainText('酷狗 × Tidal');
    await expect(topPanel.locator('.music-panel__sub')).toContainText('每周自动更新快照');
    await expect(topPanel.locator('[data-testid="music-song"]')).not.toHaveCount(0);
    await page.locator('.music-tab[data-tab="recommend"]').click();

    // 快照歌曲的真实播放地址仍需要接口，网络不可用时自动切换成本地旋律
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(card).toHaveAttribute('data-source', 'local');
    await expect(page.locator('.mp-source')).toContainText('本地旋律');
    await expect(page.locator('.mp-message')).toContainText('本地旋律');
    await expect(page.locator('.mp-cover__disc')).toHaveClass(/is-spinning/);
    await expect(page.locator('[data-testid="music-title"]')).toContainText(firstSongTitle);
    await expect(page.locator('[data-testid="music-play"]')).toHaveAttribute('aria-label', '暂停');

    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'paused');
    await expect(page.locator('[data-testid="music-play"]')).toHaveAttribute('aria-label', '播放');
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');

    // 播放器收藏按钮
    await page.locator('.mp-fav').click();
    await expect(page.locator('.mp-fav')).toHaveClass(/is-active/);
    await expect
      .poll(async () =>
        page.evaluate(() => JSON.parse(localStorage.getItem('peachy.v1.music') || '{}').favorites?.length || 0),
      )
      .toBe(1);

    // 静音与音量持久化
    const readVolume = () =>
      page.evaluate(() => {
        try {
          return JSON.parse(localStorage.getItem('peachy.v1.music') || '{}').volume;
        } catch {
          return null;
        }
      });
    await page.locator('button[aria-label="静音"]').click();
    await expect(page.locator('button[aria-label="取消静音"]')).toBeVisible();
    await expect.poll(readVolume).toBe(0);
    await page.locator('button[aria-label="取消静音"]').click();
    await expect(page.locator('button[aria-label="静音"]')).toBeVisible();
    await expect.poll(async () => Number(await readVolume())).toBeGreaterThan(0.5);
    await page.locator('#music-volume').evaluate((el) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, '0.35');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect.poll(async () => Number(await readVolume()).toFixed(2)).toBe('0.35');

    await page.reload();
    await page.locator('.entry-choice--game').click();
    await expect(page.locator('#music-volume')).toHaveValue('0.35');
    await page.locator('.music-tab[data-tab="favorites"]').click();
    const favPanel = page.locator('[data-testid="music-panel-favorites"]');
    await expect(favPanel.locator('[data-testid="music-song"]')).toHaveCount(1);
    await expect(favPanel).toContainText(firstSongTitle);
    await page.locator('.game-back').click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);
  });

  test('二次元照片形象：用户页头像从 acg/adaptive 获取并缓存，音乐盒头图固定不变', async ({ page }) => {
    const acgCalls = await mockAcgImage(page);
    await page.route('**/api.yaohud.cn/api/music/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--video').click();
    await page.locator('.nav-item', { hasText: '用户' }).click();

    const avatar = page.locator('.profile-card__avatar img.profile-card__avatar-img');
    await expect(avatar).toBeVisible();
    await expect(avatar).toHaveAttribute('src', 'https://img.test/acg-figure.png');
    await expect.poll(() => avatar.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
    await expect.poll(() => acgCalls.length).toBeGreaterThan(0);
    expect(acgCalls.every((call) => call.key === 'uRedDLPCaHqLgMYazRe')).toBe(true);

    const cached = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('peachy.v1.acg.image') || 'null'),
    );
    expect(cached?.url).toBe('https://img.test/acg-figure.png');
    expect(cached?.fetchedAt).toBeGreaterThan(0);

    // 音乐盒头图固定为本地原创插画，不再请求 acg 接口，也不会随刷新换图
    const profileCalls = acgCalls.length;
    await page.locator('.profile-entry-btn').click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);
    await page.locator('.entry-choice--game').click();
    await expect(page.locator('.music-hero__art')).toBeVisible();
    await expect(page.locator('.music-hero__art')).toHaveJSProperty('tagName', 'svg');
    await expect(page.locator('img.music-hero__photo')).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(acgCalls.length).toBe(profileCalls);
  });

  test('二次元照片形象：接口不可用时用户页头像回退本地插画，音乐盒头图不受影响', async ({ page }) => {
    await page.route('**/api.yaohud.cn/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--game').click();
    await expect(page.locator('.music-hero__art')).toBeVisible();
    await expect(page.locator('.music-hero__art')).toHaveJSProperty('tagName', 'svg');
    await expect(page.locator('img.music-hero__photo')).toHaveCount(0);
    await page.locator('.game-back').click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);
    await page.locator('.entry-choice--video').click();
    await page.locator('.nav-item', { hasText: '用户' }).click();
    await expect(page.locator('.profile-card__avatar svg')).toBeVisible();
    await expect(page.locator('.profile-card__avatar img')).toHaveCount(0);
    const cached = await page.evaluate(() => localStorage.getItem('peachy.v1.acg.image'));
    expect(cached).toBeNull();
  });

  test('记录页：只有恶魔娘 AI 对话与三个按键（无 3D 形象），川渝方言点读、收藏与 OmniRoute 对话', async ({ page }) => {
    await page.addInitScript(() => {
      const state = { spoken: [], cancelled: 0 };
      window.__speechState = state;
      const speak = (utterance) => {
        state.spoken.push({ text: utterance.text, lang: utterance.lang });
        if (typeof utterance.onstart === 'function') utterance.onstart();
        setTimeout(() => {
          if (typeof utterance.onend === 'function') utterance.onend();
        }, 250);
      };
      const cancel = () => {
        state.cancelled += 1;
      };
      const getVoices = () => [];
      const fakeSynth = { speak, cancel, getVoices, speaking: false, pending: false, paused: false };
      try {
        Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: fakeSynth });
      } catch {
        const synth = window.speechSynthesis;
        if (synth) {
          for (const [key, value] of [
            ['speak', speak],
            ['cancel', cancel],
            ['getVoices', getVoices],
          ]) {
            try {
              Object.defineProperty(synth, key, { configurable: true, value });
            } catch {
              // 忽略无法覆盖的环境
            }
          }
        }
      }
      if (typeof window.SpeechSynthesisUtterance !== 'function') {
        window.SpeechSynthesisUtterance = class {
          constructor(text) {
            this.text = text;
            this.lang = '';
            this.voice = null;
            this.rate = 1;
            this.pitch = 1;
            this.volume = 1;
          }
        };
      }
    });
    await mockAcgImage(page);
    await page.addInitScript(() => {
      try {
        localStorage.setItem(
          'peachy.v1.omniroute',
          JSON.stringify({ baseUrl: 'http://localhost:20128/v1', apiKey: '', model: 'auto' }),
        );
      } catch {
        // 忽略存储不可用
      }
    });
    const aiCalls = [];
    await page.route('**/v1/chat/completions', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      aiCalls.push({ url: route.request().url(), body });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [{ message: { content: '哼，莫怄气，本恶魔陪你慢慢聊！' } }],
        }),
      });
    });
    await page.goto('/');
    await page.locator('.entry-choice--record').click();

    // 只有恶魔娘，不再有天使娘与旧版记录输入 / 邮件 / 数据库界面
    await expect(page.locator('.record-card')).toHaveCount(0);
    await expect(page.locator('.record-card--angel')).toHaveCount(0);
    await expect(page.locator('.record-card--demon')).toHaveCount(0);
    await expectNoMailUi(page);
    await expectNoDbUi(page);
    await expect(page.locator('.record-mail-chip')).toHaveCount(0);

    const stage = page.locator('[data-testid="demon-stage"]');
    await expect(stage).toBeVisible();
    await expect(stage.locator('.demon-ai-chip')).toContainText('AI 已就绪');
    await expect(stage.locator('.demon-ai-chip')).toContainText('无需部署');
    // 3D 形象与妖狐照片已删除，只保留对话气泡、输入框与三个按键
    await expect(page.locator('.demon-stage__model')).toHaveCount(0);
    await expect(page.locator('.demon-figure')).toHaveCount(0);
    await expect(page.locator('.demon-name')).toHaveCount(0);
    await expect(page.locator('.demon-refresh')).toHaveCount(0);
    await expect(page.locator('img.demon-photo')).toHaveCount(0);
    await expect(page.locator('svg.demon-mascot')).toHaveCount(0);

    const actions = page.locator('.record-actions .record-action');
    await expect(actions).toHaveCount(3);
    await expect(actions.nth(0)).toContainText('川渝骂人方言');
    await expect(actions.nth(1)).toContainText('AI 连接');
    await expect(actions.nth(2)).toContainText('我的下载');
    await expect(actions.nth(0)).toContainText('600 条不重复');

    // 川渝方言：600 条不重复，点击词条让恶魔娘读出来，并可收藏
    await actions.nth(0).click();
    let sheet = page.locator('.record-sheet--scold');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('.scold-summary')).toContainText('600');
    await expect(sheet.locator('.scold-summary')).toContainText('已全部去重');
    await expect(sheet.locator('.scold-item')).toHaveCount(40);
    await expect(sheet.locator('.scold-more')).toContainText('还有 560 条');
    const firstPhrase = sheet.locator('.scold-item').first();
    const firstText = (await firstPhrase.locator('.scold-item__text').innerText()).trim();
    await firstPhrase.locator('.scold-item__speak').click();
    await expect
      .poll(() => page.evaluate(() => window.__speechState.spoken.at(-1)?.text))
      .toBe(firstText);
    expect((await page.evaluate(() => window.__speechState.spoken.at(-1))).lang).toBe('zh-CN');
    await expect(sheet.locator('.scold-now')).toContainText('恶魔娘正在读');
    await expect(sheet.locator('.scold-now')).toContainText(firstText);

    await firstPhrase.locator('.scold-item__fav').click();
    await expect(firstPhrase.locator('.scold-item__fav')).toHaveAttribute('aria-pressed', 'true');
    await sheet.locator('.scold-more').click();
    await expect(sheet.locator('.scold-item')).toHaveCount(80);
    await sheet.locator('.scold-filters .chip', { hasText: '重庆话' }).click();
    await expect(sheet.locator('.scold-item').first()).toHaveAttribute('data-dialect', 'chongqing');
    await expect(sheet.locator('.scold-item').first().locator('.scold-item__dialect')).toHaveText('重庆话');
    await sheet.locator('.record-sheet__close').click();
    await expect(page.locator('.record-sheet')).toHaveCount(0);
    await expect(page.locator('.record-action[data-action="downloads"]')).toContainText('收藏的方言 1 条');

    // 与接入 AI 的恶魔娘对话：通用助手式回答，支持连续对话，AI 回复只用文字不朗读
    const spokenBeforeChat = await page.evaluate(() => window.__speechState.spoken.length);
    await page.locator('#demon-chat-input').fill('今天好累');
    await page.locator('.demon-chat__send').click();
    await expect(page.locator('.demon-bubble')).toContainText('本恶魔陪你慢慢聊');
    await expect(page.locator('.demon-ai-chip')).toContainText('OmniRoute 已响应');
    expect(aiCalls.length).toBeGreaterThan(0);
    expect(aiCalls[aiCalls.length - 1].url).toContain('/v1/chat/completions');
    expect(aiCalls[aiCalls.length - 1].body.model).toBe('auto');
    expect(aiCalls[aiCalls.length - 1].body.messages[0].content).toContain('通用');
    expect(
      aiCalls[aiCalls.length - 1].body.messages.some(
        (message) => message.role === 'user' && message.content === '今天好累',
      ),
    ).toBe(true);
    await page.locator('#demon-chat-input').fill('帮我写一句周报');
    await page.locator('.demon-chat__send').click();
    await expect.poll(() => aiCalls.length).toBe(2);
    expect(
      aiCalls[1].body.messages.some(
        (message) => message.role === 'assistant' && message.content.includes('本恶魔陪你慢慢聊'),
      ),
    ).toBe(true);
    expect(
      aiCalls[1].body.messages.some(
        (message) => message.role === 'user' && message.content === '帮我写一句周报',
      ),
    ).toBe(true);
    expect(await page.evaluate(() => window.__speechState.spoken.length)).toBe(spokenBeforeChat);
  });

  test('记录页：OmniRoute 不可用时自动切换免密钥在线 AI，无需本地部署', async ({ page }) => {
    const onlineCalls = [];
    await page.route('**/api.yaohud.cn/api/acg/**', (route) => route.abort());
    await page.route('**/v1/chat/completions', (route) => route.abort());
    await page.route('**/ai-gateway.kilo.ai/**', async (route) => {
      onlineCalls.push({
        url: route.request().url(),
        body: route.request().postDataJSON(),
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [{ message: { content: '哼，在线 AI 已上线，莫得问题！' } }],
        }),
      });
    });
    await page.goto('/');
    await page.locator('.entry-choice--record').click();
    await expect(page.locator('.demon-ai-chip')).toContainText('无需部署');
    await page.locator('#demon-chat-input').fill('你在不在');
    await page.locator('.demon-chat__send').click();
    await expect(page.locator('.demon-bubble')).toContainText('在线 AI 已上线');
    await expect(page.locator('.demon-ai-chip')).toContainText('在线 AI 已响应');
    await expect(page.locator('.demon-ai-note')).toHaveCount(0);
    expect(onlineCalls.length).toBeGreaterThan(0);
    expect(onlineCalls[0].url).toContain('ai-gateway.kilo.ai');
    expect(onlineCalls[0].body.stream).toBe(true);
    expect(
      onlineCalls[0].body.messages.some(
        (message) => message.role === 'user' && message.content === '你在不在',
      ),
    ).toBe(true);
  });

  test('记录页：AI 连接介绍页、直接安装与安装信息，我的下载删除确认', async ({ page }) => {
    await page.route('**/api.yaohud.cn/api/acg/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--record').click();

    // 3D 形象已删除：不再渲染本地 3D 恶魔娘或妖狐照片
    const stage = page.locator('[data-testid="demon-stage"]');
    await expect(stage).toBeVisible();
    await expect(page.locator('.demon-stage__model')).toHaveCount(0);
    await expect(page.locator('.demon-figure')).toHaveCount(0);
    await expect(page.locator('svg.demon-mascot')).toHaveCount(0);
    await expect(page.locator('img.demon-photo')).toHaveCount(0);

    // 先收藏一条川渝方言，后面与已下载 AI 一起出现在我的下载
    await page.locator('.record-action[data-action="scold"]').click();
    let sheet = page.locator('.record-sheet--scold');
    const phraseText = (await sheet.locator('.scold-item__text').first().innerText()).trim();
    await sheet.locator('.scold-item__fav').first().click();
    await sheet.locator('.record-sheet__close').click();

    // AI 连接：单独列出每个 AI 的用处
    await page.locator('.record-action[data-action="ai"]').click();
    sheet = page.locator('.record-sheet--ai');
    await expect(sheet).toBeVisible();
    const cards = sheet.locator('.ai-card');
    await expect(cards).toHaveCount(4);
    await expect(cards.nth(0)).toContainText('OmniRoute');
    await expect(cards.nth(0)).toContainText('280 MB 内存');
    await expect(cards.nth(1)).toContainText('Ollama');
    for (let index = 0; index < 4; index += 1) {
      const text = (await cards.nth(index).innerText()).trim();
      expect(text.length).toBeGreaterThan(12);
    }

    // 点击 OmniRoute 进入介绍页：用处、链接、保存位置、内存、配置
    await cards.nth(0).click();
    const detail = sheet.locator('.ai-detail');
    await expect(detail).toBeVisible();
    await expect(sheet.locator('#record-sheet-title')).toContainText('OmniRoute');
    await expect(detail.locator('.ai-uses')).toContainText('恶魔娘');
    await expect(detail.locator('.ai-uses li').first()).toBeVisible();
    const link = detail.locator('.ai-link').first();
    await expect(link).toHaveAttribute('href', 'https://github.com/cheaper-inference/OmniRoute');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(detail.locator('.ai-spec')).toContainText('保存位置');
    await expect(detail.locator('.ai-spec')).toContainText('需要内存');
    await expect(detail.locator('.ai-spec')).toContainText('280 MB');
    await expect(detail.locator('.ai-spec')).toContainText('120 MB');
    await expect(detail.locator('.ai-config')).toContainText('http://localhost:20128/v1');
    await expect(detail.locator('.ai-install-btn')).toContainText('直接安装');

    // 直接安装：自动下载进度 → 完成后给出保存位置 / 内存 / 配置 / 文件
    await detail.locator('.ai-install-btn').click();
    await expect(detail.locator('.ai-install-status')).toHaveAttribute('data-status', 'installing');
    await expect(detail.locator('.ai-install-status')).toContainText('%');
    await expect(detail.locator('.ai-install-status.is-done')).toBeVisible({ timeout: 8000 });
    await expect(detail.locator('.ai-install-status')).toContainText('安装完成');
    await expect(detail.locator('.ai-install-status')).toContainText('保存位置');
    await expect(detail.locator('.ai-install-status')).toContainText('占用内存：280 MB');
    await expect(detail.locator('.ai-result__files li')).toHaveCount(5);
    await expect(detail.locator('.ai-installed-tag')).toContainText('已下载到我的下载');

    await sheet.locator('.ai-detail__back').click();
    await expect(sheet.locator('.ai-card').first().locator('.ai-card__done')).toContainText('已下载');
    await sheet.locator('.record-sheet__close').click();

    // 我的下载：收藏的方言 + 下载的 AI 两部分
    await page.locator('.record-action[data-action="downloads"]').click();
    sheet = page.locator('.record-sheet--downloads');
    const favSection = sheet.locator('.downloads-section[data-section="favorites"]');
    const aiSection = sheet.locator('.downloads-section[data-section="ai"]');
    await expect(favSection.locator('.dl-fav')).toHaveCount(1);
    await expect(favSection).toContainText(phraseText);
    await expect(aiSection.locator('.dl-ai')).toHaveCount(1);
    await expect(aiSection.locator('.dl-ai')).toContainText('OmniRoute');
    await expect(aiSection.locator('.dl-ai')).toContainText('保存位置');
    await expect(aiSection.locator('.dl-ai')).toContainText('需要内存');
    await expect(aiSection.locator('.dl-ai')).toContainText('配置');
    await expect(aiSection.locator('.dl-ai__files li')).toHaveCount(5);

    // 刷新页面后收藏与下载仍然保留
    await page.reload();
    await page.locator('.entry-choice--record').click();
    await expect(page.locator('.record-action[data-action="downloads"]')).toContainText('收藏的方言 1 条');
    await expect(page.locator('.record-action[data-action="downloads"]')).toContainText('下载的 AI 1 个');
    await page.locator('.record-action[data-action="downloads"]').click();
    sheet = page.locator('.record-sheet--downloads');
    await expect(sheet.locator('.dl-fav')).toHaveCount(1);
    await expect(sheet.locator('.dl-ai')).toHaveCount(1);

    // 删除：先弹确认框，取消不删除，确认后把所有下载清空
    await sheet.locator('.downloads-clear').click();
    const dialog = page.locator('.confirm-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('确认删除全部下载');
    await expect(dialog).toContainText('1 条收藏的方言');
    await expect(dialog).toContainText('1 个已下载 AI');
    await dialog.locator('.confirm-dialog__cancel').click();
    await expect(dialog).toHaveCount(0);
    await expect(sheet.locator('.dl-fav')).toHaveCount(1);
    await expect(sheet.locator('.dl-ai')).toHaveCount(1);

    await sheet.locator('.downloads-clear').click();
    await page.locator('.confirm-dialog__confirm').click();
    await expect(page.locator('.confirm-dialog')).toHaveCount(0);
    await expect(sheet.locator('.dl-fav')).toHaveCount(0);
    await expect(sheet.locator('.dl-ai')).toHaveCount(0);
    await expect(sheet.locator('.downloads-empty')).toHaveCount(2);
    const stored = await page.evaluate(() => ({
      favorites: localStorage.getItem('peachy.v1.record.favorites'),
      downloads: localStorage.getItem('peachy.v1.record.downloads'),
    }));
    expect(stored.favorites).toBeNull();
    expect(stored.downloads).toBeNull();
    await sheet.locator('.record-sheet__close').click();
    await expect(page.locator('.record-action[data-action="downloads"]')).toContainText('下载的 AI 0 个');
  });

  test('音乐：网易云接口搜索播放与 OmniRoute AI 点歌', async ({ page }) => {
    const wav = makeWav(10);
    const calls = [];
    const kgCatalog = {
      '二次元': [{ n: 1, name: '二次元心动', singer: '初音未来', album: '次元恋歌' }],
      '可爱': [{ n: 1, name: '草莓棉花糖', singer: '甜心少女', album: '糖果屋' }],
      '热歌榜': [{ n: 1, name: '偏爱', singer: '张芸京', album: '破天荒' }],
    };
    const tidalCatalog = {
      '热歌榜': [{ n: 1, name: '热爱105°C的你', singer: '阿肆', album: '热爱105°C的你' }],
    };
    await page.route('**/api.yaohud.cn/api/acg/**', (route) => route.abort());
    await page.route('**/audio.test/tone.wav', (route) =>
      route.fulfill({ status: 200, contentType: 'audio/wav', body: wav }),
    );
    await page.route('**/api.yaohud.cn/api/music/**', async (route) => {
      const url = new URL(route.request().url());
      const source = url.pathname.endsWith('/wy')
        ? 'wy'
        : url.pathname.endsWith('/tidal')
          ? 'tidal'
          : 'kg';
      const msg = url.searchParams.get('msg') || '';
      const n = Number(url.searchParams.get('n') || 0);
      const key = url.searchParams.get('key') || '';
      calls.push({ source, msg, n, key });
      if (source === 'wy') {
        const title = msg.split(/\s+/)[0] || '未知歌曲';
        const data = {
          name: title,
          songname: '云村歌手',
          album: '网易云',
          picture: 'https://img.test/wy.jpg',
          musicurl: 'https://audio.test/tone.wav',
          url: 'https://audio.test/tone.wav',
        };
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ code: 200, msg: '请求成功', data }),
        });
        return;
      }
      const catalog = source === 'kg' ? kgCatalog : tidalCatalog;
      const list = catalog[msg] || [];
      if (n > 0) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            msg: '请求成功',
            data: { name: msg, singer: '测试歌手', play_url: 'https://audio.test/tone.wav' },
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, msg: '请求成功', data: { name: msg, songs: list } }),
      });
    });
    const aiCalls = [];
    await page.route('**/v1/chat/completions', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      aiCalls.push(body);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [{ message: { content: '晴天 - 周杰伦\n稻香 - 周杰伦' } }],
        }),
      });
    });
    await page.addInitScript(() => {
      try {
        localStorage.setItem(
          'peachy.v1.omniroute',
          JSON.stringify({ baseUrl: 'http://localhost:20128/v1', apiKey: '', model: 'auto' }),
        );
      } catch {
        // 忽略存储不可用
      }
    });
    await page.goto('/');
    await page.locator('.entry-choice--game').click();
    await expect(page.locator('.music-hero__pills')).toContainText('网易云 · OmniRoute AI');

    // 通用搜索：酷狗、Tidal 没有结果时回退到网易云接口
    await page.locator('#music-search-input').fill('网易云专属');
    await page.locator('.music-search__btn').click();
    const searchResult = page.locator('.music-search-result');
    await expect(searchResult).toBeVisible();
    await expect(searchResult.locator('[data-testid="music-song"]')).toHaveCount(1);
    await expect(searchResult.locator('[data-testid="music-song"]')).toContainText('网易云专属');
    await expect(searchResult.locator('[data-testid="music-song"]')).toContainText('网易云');
    await expect(searchResult.locator('[data-testid="music-song"]')).toHaveAttribute('data-source', 'wy');
    expect(
      calls.some(
        (call) =>
          call.source === 'wy' && call.msg === '网易云专属' && call.key === 'uRedDLPCaHqLgMYazRe',
      ),
    ).toBe(true);

    await searchResult.locator('[data-testid="music-song"] .music-song__main').click();
    const card = page.locator('[data-testid="music-card"]');
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(card).toHaveAttribute('data-source', 'online');
    await expect(page.locator('[data-testid="music-title"]')).toContainText('网易云专属');
    await expect(page.locator('.mp-artist')).toContainText('网易云');

    // OmniRoute AI 点歌：调用网关推荐歌名后自动搜索音乐接口
    await page.locator('.music-link-btn').click();
    await page.locator('#music-ai-input').fill('想听周杰伦');
    await page.locator('.music-ai__btn').click();
    await expect(page.locator('.music-ai__status--ready')).toContainText('OmniRoute 为「想听周杰伦」');
    const aiResult = page.locator('.music-search-result');
    await expect(aiResult).toBeVisible();
    await expect(aiResult.locator('h3')).toContainText('AI 点歌');
    await expect(aiResult.locator('[data-testid="music-song"]')).toHaveCount(2);
    await expect(aiResult).toContainText('晴天');
    await expect(aiResult).toContainText('稻香');
    await expect(aiResult.locator('[data-testid="music-song"]').first()).toHaveAttribute(
      'data-source',
      'wy',
    );
    expect(aiCalls).toHaveLength(1);
    expect(aiCalls[0].model).toBe('auto');
    expect(
      aiCalls[0].messages.some(
        (message) => message.role === 'user' && message.content === '想听周杰伦',
      ),
    ).toBe(true);
    await expect(page.locator('.music-ai__status a')).toHaveAttribute(
      'href',
      'https://github.com/cheaper-inference/OmniRoute',
    );
  });
});
