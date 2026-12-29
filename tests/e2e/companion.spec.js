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

test.describe('ZWL 入口选择、音乐播放器与方言记录', () => {
  test('启动先出现粉蓝渐变圆形选择页，ZWL 连笔字标与三个入口可用', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/ZWL/);
    await expect(page.locator('.entry-choice')).toHaveCount(3);
    await expect(page.locator('.entry-choice__label')).toHaveText(['视频', '游戏', '记录']);
    await expect(page.locator('.entry-choice--game .entry-choice__desc')).toContainText('音乐播放器');
    await expect(page.locator('.entry-choice--record .entry-choice__desc')).toContainText('方言安慰');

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
    await expect(page.locator('.nav-item')).toHaveText(['首页', '分类', '用户']);
    const brandLogo = page.locator('.home-top .brand__logo');
    await expect(brandLogo).toBeVisible();
    await expect(brandLogo).toHaveAttribute('aria-label', 'ZWL');
    await expect(page.locator('.home-top .brand')).toHaveAttribute('aria-label', 'ZWL');
  });

  test('音乐播放器：默认播放列表、本地旋律兜底、切歌、暂停与音量记忆', async ({ page }) => {
    await page.route('**/itunes.apple.com/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--game').click();

    const card = page.locator('[data-testid="music-card"]');
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-status', 'idle');
    await expect(page.locator('.game-brand__logo')).toBeVisible();
    await expect(page.locator('.music-chip')).toContainText('音乐');
    await expect(page.locator('.game-nav')).toHaveCount(0);
    await expect(page.locator('.game-voice-chip')).toHaveCount(0);
    await expect(page.locator('.music-bar')).toHaveCount(0);
    await expect(page.locator('.mp-track')).toHaveCount(6);
    await expect(page.locator('[data-testid="music-title"]')).toContainText('青花瓷');
    await expect(page.locator('.mp-empty').first()).toContainText('快捷标签');

    // 网络不可用时自动切换成本地旋律
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(card).toHaveAttribute('data-source', 'local');
    await expect(page.locator('[data-testid="music-play"]')).toHaveAttribute('aria-label', '暂停');
    await expect(page.locator('.mp-source')).toContainText('本地旋律');
    await expect(page.locator('.mp-message')).toContainText('本地旋律');
    await expect(page.locator('.mp-cover__disc')).toHaveClass(/is-spinning/);

    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'paused');
    await expect(page.locator('[data-testid="music-play"]')).toHaveAttribute('aria-label', '播放');
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');

    // 下一首 / 播放列表切歌 / 再点当前曲目暂停
    await page.locator('button[aria-label="下一首"]').click();
    await expect(page.locator('[data-testid="music-title"]')).toContainText('小星星');
    await expect(card).toHaveAttribute('data-status', 'playing');
    await page.locator('.mp-track', { hasText: '晴天' }).click();
    await expect(page.locator('[data-testid="music-title"]')).toContainText('晴天');
    await expect(card).toHaveAttribute('data-source', 'local');
    await page.locator('.mp-track.is-active').click();
    await expect(card).toHaveAttribute('data-status', 'paused');
    await page.locator('.mp-track.is-active').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await page.locator('button[aria-label="上一首"]').click();
    await expect(page.locator('[data-testid="music-title"]')).toContainText('双截棍');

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
    await page.locator('.game-back').click();
    await expect(page.locator('.entry-choice')).toHaveCount(3);
  });

  test('音乐播放器：在线试听、搜索歌曲、快捷搜索与暂停继续', async ({ page }) => {
    const wav = makeWav(20);
    await page.route('**/itunes.apple.com/**', async (route) => {
      const url = new URL(route.request().url());
      const term = url.searchParams.get('term') || '';
      const trackId = 1000 + Array.from(term).reduce((sum, char) => sum + char.codePointAt(0), 0);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            {
              trackId,
              trackName: `${term} 试听版`,
              artistName: '测试歌手',
              previewUrl: 'https://audio.test/tone.wav',
              artworkUrl100: '',
              primaryGenreName: 'Mandopop',
            },
          ],
        }),
      });
    });
    await page.route('**/audio.test/tone.wav', (route) =>
      route.fulfill({ status: 200, contentType: 'audio/wav', body: wav }),
    );
    await page.goto('/');
    await page.locator('.entry-choice--game').click();

    const card = page.locator('[data-testid="music-card"]');
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(card).toHaveAttribute('data-source', 'online');
    await expect(page.locator('.mp-source')).toContainText('在线试听');

    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'paused');
    await page.locator('[data-testid="music-play"]').click();
    await expect(card).toHaveAttribute('data-status', 'playing');

    // 输入框搜索
    await page.locator('#music-search-input').fill('周杰伦');
    await page.locator('.mp-search__btn').click();
    await expect(page.locator('.mp-result')).toHaveCount(1);
    await expect(page.locator('.mp-result')).toContainText('周杰伦 试听版');
    await expect(page.locator('.mp-result')).toContainText('测试歌手');
    await page.locator('.mp-result').click();
    await expect(page.locator('[data-testid="music-title"]')).toContainText('周杰伦 试听版');
    await expect(card).toHaveAttribute('data-status', 'playing');
    await expect(card).toHaveAttribute('data-source', 'online');

    // 快捷搜索
    await page.locator('.mp-quick__chip', { hasText: '孤勇者' }).click();
    await expect(page.locator('.mp-result')).toContainText('孤勇者 试听版');
    await page.locator('.mp-result').click();
    await expect(page.locator('[data-testid="music-title"]')).toContainText('孤勇者 试听版');
    await expect(card).toHaveAttribute('data-status', 'playing');
  });

  test('记录页：天使娘安慰、恶魔娘骂人、左右箭头按顺序切换方言、换一句、保存记录且不再有邮件功能', async ({ page }) => {
    await page.goto('/');
    await page.locator('.entry-choice--record').click();

    await expect(page.locator('.record-card')).toHaveCount(2);
    await expect(page.locator('.record-card--angel')).toContainText('天使娘');
    await expect(page.locator('.record-card--angel')).toContainText('暖心安慰');
    await expect(page.locator('.record-card--angel .record-write-btn')).toContainText('让天使娘安慰我');
    await expect(page.locator('.record-card--demon')).toContainText('恶魔娘');
    await expect(page.locator('.record-card--demon')).toContainText('火力全开');
    await expect(page.locator('.record-card--demon .record-write-btn')).toContainText('让恶魔娘开骂');
    await expect(page.locator('.record-card .pet')).toHaveCount(2);
    await expect(page.locator('.record-disclaimer')).toContainText('纯属搞笑吐槽');
    await expect(page.locator('.record-disclaimer')).toContainText('暖心安慰');
    await expect(page.locator('.record-chip')).toContainText('方言 11 种');
    await expect(page.locator('.game-brand__logo')).toBeVisible();
    await expect(page.locator('.record-mail-chip')).toHaveCount(0);
    await expectNoMailUi(page);
    await expectNoDbUi(page);

    const history = page.locator('[data-testid="record-db"]');
    await expect(history).toHaveAttribute('data-db-state', 'ready');
    await expect(page.locator('.record-history__empty')).toContainText('还没有方言记录');
    await expect(page.locator('.record-db-bar__name')).toContainText('保存在当前设备');
    await expect(page.locator('[aria-label="导出记录文件"]')).toBeDisabled();
    await expect(page.locator('[aria-label="清空方言记录"]')).toBeDisabled();

    // 天使娘：暖心安慰
    await page.locator('.record-card--angel .record-write-btn').click();
    let sheet = page.locator('.record-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('h2')).toContainText('找天使娘方言安慰');
    await expect(sheet.locator('.dialect-chip')).toHaveCount(0);
    const prevBtn = sheet.locator('.dialect-arrow--prev');
    const nextBtn = sheet.locator('.dialect-arrow--next');
    await expect(prevBtn).toHaveAttribute('aria-label', '上一个方言');
    await expect(nextBtn).toHaveAttribute('aria-label', '下一个方言');
    await expect(sheet.locator('.dialect-current')).toContainText('四川话');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'sichuan');
    const angelLine = await sheet.locator('#record-input').inputValue();
    expect(angelLine.length).toBeGreaterThan(4);

    // 左箭头上一个（循环到最后一个），右箭头下一个（按固定顺序）
    await prevBtn.click();
    await expect(sheet.locator('.dialect-current')).toContainText('山东话');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'shandong');
    await nextBtn.click();
    await expect(sheet.locator('.dialect-current')).toContainText('四川话');
    await nextBtn.click();
    await expect(sheet.locator('.dialect-current')).toContainText('重庆话');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'chongqing');
    await nextBtn.click();
    await expect(sheet.locator('.dialect-current')).toContainText('东北话');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'dongbei');
    await expect(sheet.locator('#record-input')).not.toHaveValue(angelLine);
    await expect(sheet.locator('.record-dialect-pill')).toContainText('东北话');
    await expect(sheet.locator('.record-dialect-pill')).toContainText('温柔安慰');
    await expectNoDbUi(page);

    const beforeRefresh = await sheet.locator('#record-input').inputValue();
    await sheet.locator('.record-refresh').click();
    await expect(sheet.locator('#record-input')).not.toHaveValue(beforeRefresh);
    await sheet.locator('#record-input').fill('测试用东北话来一句方言吐槽');
    await sheet.locator('.record-form .record-primary').click();

    await expect(sheet.locator('.record-saved')).toContainText('已经保存好啦');
    await expect(sheet.locator('.record-saved__quote')).toContainText('测试用东北话来一句方言吐槽');
    await expect(sheet.locator('.record-sent__db')).toHaveCount(0);
    await expectNoDbUi(page);
    await expectNoMailUi(page);

    await expect.poll(async () => (await readDbRecords(page)).length).toBe(1);
    const firstRows = await readDbRecords(page);
    expect(firstRows[0]).toMatchObject({
      target: 'angel',
      role: '天使娘',
      style: '暖心安慰',
      dialectId: 'dongbei',
      dialect: '东北话',
      content: '测试用东北话来一句方言吐槽',
    });
    expect(firstRows[0].words).toBe('测试用东北话来一句方言吐槽'.length);
    expect(firstRows[0]).not.toHaveProperty('emailTo');
    expect(firstRows[0]).not.toHaveProperty('emailStatus');
    expect(firstRows[0]).not.toHaveProperty('channel');
    expect(firstRows[0]).not.toHaveProperty('mood');

    const info = await readDbInfo(page);
    expect(info.version).toBe(2);
    expect(info.stores).toContain('records');
    expect(info.indexes).toEqual(
      expect.arrayContaining(['byCreatedAt', 'byTarget', 'byDialect']),
    );
    expect(info.indexes).not.toContain('byEmailStatus');

    await sheet.locator('.record-sent__actions .record-primary').click();
    await expect(page.locator('.record-sheet')).toHaveCount(0);
    const angelItem = page.locator('.record-history__item--angel');
    await expect(angelItem).toHaveCount(1);
    await expect(angelItem).toContainText('测试用东北话来一句方言吐槽');
    await expect(angelItem).toHaveAttribute('data-dialect', 'dongbei');
    await expect(angelItem.locator('.record-history__who')).toContainText('天使娘');
    await expect(angelItem.locator('.record-history__who')).toContainText('东北话');
    await expect(angelItem.locator('.record-history__tag')).toContainText('已保存 · 暖心安慰');
    await expect(page.locator('[aria-label="导出记录文件"]')).toBeEnabled();
    await expect(page.locator('[aria-label="清空方言记录"]')).toBeEnabled();
    await expectNoDbUi(page);
    await expectNoMailUi(page);

    // 恶魔娘：火力全开；方言停留在上一次切到的东北话，右箭头下一个是广东话
    await page.locator('.record-card--demon .record-write-btn').click();
    sheet = page.locator('.record-sheet');
    await expect(sheet.locator('h2')).toContainText('找恶魔娘方言骂人');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'dongbei');
    await sheet.locator('.dialect-arrow--next').click();
    await expect(sheet.locator('.dialect-current')).toContainText('广东话');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'guangdong');
    await expect(sheet.locator('.record-dialect-pill')).toContainText('广东话');
    await expect(sheet.locator('.record-dialect-pill')).toContainText('毒舌开骂');
    await sheet.locator('#record-input').fill('恶魔娘广东话开骂测试');
    await sheet.locator('.record-form .record-primary').click();
    await expect(sheet.locator('.record-saved')).toContainText('已经保存好啦');
    await expectNoDbUi(page);
    await expectNoMailUi(page);
    await sheet.locator('.record-sent__actions .record-primary').click();

    const demonItem = page.locator('.record-history__item--demon');
    await expect(demonItem).toHaveCount(1);
    await expect(demonItem).toContainText('恶魔娘广东话开骂测试');
    await expect(demonItem).toHaveAttribute('data-dialect', 'guangdong');
    await expect(demonItem.locator('.record-history__who')).toContainText('恶魔娘');
    await expect(demonItem.locator('.record-history__who')).toContainText('广东话');
    await expect(demonItem.locator('.record-history__tag')).toContainText('已保存 · 火力全开');
    await expect(page.locator('.record-history__item')).toHaveCount(2);
    await expectNoDbUi(page);

    const rows = await readDbRecords(page);
    expect(rows).toHaveLength(2);
    expect(rows.find((item) => item.target === 'demon')).toMatchObject({
      role: '恶魔娘',
      style: '火力全开',
      dialectId: 'guangdong',
      dialect: '广东话',
      content: '恶魔娘广东话开骂测试',
    });
    await expectNoMailUi(page);
  });

  test('记录页：记录刷新后仍保留，并可导出文件、删除与清空', async ({ page }) => {
    await page.goto('/');
    await page.locator('.entry-choice--record').click();
    const history = page.locator('.record-history');
    await expect(history).toHaveAttribute('data-db-state', 'ready');
    await expect(page.locator('.record-history__empty')).toContainText('还没有方言记录');

    await page.locator('.record-card--angel .record-write-btn').click();
    let sheet = page.locator('.record-sheet');
    await expect(sheet.locator('.record-db-pill')).toHaveCount(0);
    await expectNoDbUi(page);
    await sheet.locator('#record-input').fill('写进本机的方言记录');
    await sheet.locator('.record-form .record-primary').click();
    await expect(sheet.locator('.record-saved')).toBeVisible();
    await sheet.locator('.record-sent__actions .record-primary').click();
    await expect(page.locator('.record-history__item')).toContainText('写进本机的方言记录');

    // 刷新页面后重新读取，记录仍然存在
    await page.reload();
    await page.locator('.entry-choice--record').click();
    await expect(history).toHaveAttribute('data-db-state', 'ready');
    await expect(page.locator('.record-history__item')).toContainText('写进本机的方言记录');
    const rows = await readDbRecords(page);
    expect(rows).toHaveLength(1);
    expect(rows[0].content).toBe('写进本机的方言记录');

    // 导出文件
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[aria-label="导出记录文件"]').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^zwl-dialect-\d{8}-\d{4}\.json$/);
    const exported = JSON.parse(readFileSync(await download.path(), 'utf8'));
    expect(exported.app).toBe('ZWL · 方言记录');
    expect(exported.database).toBe('peachy-tv-db');
    expect(exported.table).toBe('records');
    expect(exported.total).toBe(1);
    expect(exported.records[0].content).toBe('写进本机的方言记录');
    expect(exported.records[0]).not.toHaveProperty('emailTo');
    expect(exported.records[0]).not.toHaveProperty('emailStatus');

    // 删除单条记录
    await page.locator('.record-history__delete').click();
    await expect(page.locator('.record-history__item')).toHaveCount(0);
    await expect(page.locator('.record-history__empty')).toBeVisible();
    expect(await readDbRecords(page)).toHaveLength(0);
    await expect(page.locator('[aria-label="导出记录文件"]')).toBeDisabled();

    // 再写一条并清空数据库
    await page.locator('.record-card--demon .record-write-btn').click();
    sheet = page.locator('.record-sheet');
    await sheet.locator('#record-input').fill('准备被清空的方言记录');
    await sheet.locator('.record-form .record-primary').click();
    await expect(sheet.locator('.record-saved')).toBeVisible();
    await sheet.locator('.record-sent__actions .record-primary').click();
    await expect(page.locator('.record-history__item')).toHaveCount(1);
    await expect.poll(async () => (await readDbRecords(page)).length).toBe(1);
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('[aria-label="清空方言记录"]').click();
    await expect(page.locator('.record-history__item')).toHaveCount(0);
    await expect(page.locator('.record-history__empty')).toBeVisible();
    expect(await readDbRecords(page)).toHaveLength(0);
  });

  test('记录页：旧版 localStorage 记录自动迁移进数据库并补全方言', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem(
        'peachy.v1.records',
        JSON.stringify([
          {
            id: 'legacy-1',
            target: 'demon',
            content: '旧版本留下的方言吐槽',
            time: '2026/12/27 08:00:00',
          },
        ]),
      );
    });
    await page.reload();
    await page.locator('.entry-choice--record').click();
    const history = page.locator('.record-history');
    await expect(history).toHaveAttribute('data-db-state', 'ready');
    const item = page.locator('.record-history__item');
    await expect(item).toHaveCount(1);
    await expect(item).toContainText('旧版本留下的方言吐槽');
    await expect(item).toHaveAttribute('data-dialect', 'sichuan');
    await expect(item.locator('.record-history__who')).toContainText('恶魔娘');
    await expect(item.locator('.record-history__who')).toContainText('四川话');

    await expect.poll(async () => (await readDbRecords(page)).length).toBe(1);
    const rows = await readDbRecords(page);
    expect(rows[0]).toMatchObject({
      id: 'legacy-1',
      target: 'demon',
      role: '恶魔娘',
      style: '火力全开',
      dialectId: 'sichuan',
      dialect: '四川话',
      content: '旧版本留下的方言吐槽',
    });
    const legacy = await page.evaluate(() => localStorage.getItem('peachy.v1.records'));
    expect(legacy).toBeNull();
  });

  test('记录页：四川话 / 重庆话语料充足，点击句子或按钮可以朗读', async ({ page }) => {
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
    await page.goto('/');
    await page.locator('.entry-choice--record').click();
    await page.locator('.record-card--angel .record-write-btn').click();
    const sheet = page.locator('.record-sheet');
    await expect(sheet.locator('.dialect-current')).toContainText('四川话');

    // 四川话 / 重庆话语料阅读：右箭头切到重庆话后句子不同，且可以点「朗读」
    await sheet.locator('.dialect-arrow--next').click();
    await expect(sheet.locator('.dialect-current')).toContainText('重庆话');
    await expect(sheet.locator('.dialect-current')).toHaveAttribute('data-dialect-id', 'chongqing');
    const chongqingLine = await sheet.locator('#record-input').inputValue();
    expect(chongqingLine.length).toBeGreaterThan(4);
    await sheet.locator('.record-speak').click();
    await expect
      .poll(() => page.evaluate(() => window.__speechState.spoken.at(-1)?.text))
      .toBe(chongqingLine);
    const firstSpeech = await page.evaluate(() => window.__speechState.spoken.at(-1));
    expect(firstSpeech.lang).toBe('zh-CN');

    const customLine = '重庆崽儿说话就是巴适，莫在这儿跟我两个装神';
    await sheet.locator('#record-input').fill(customLine);
    await sheet.locator('.record-form .record-primary').click();
    await expect(sheet.locator('.record-saved')).toBeVisible();
    await sheet.locator('.record-saved__speak').click();
    await expect
      .poll(() => page.evaluate(() => window.__speechState.spoken.at(-1)?.text))
      .toBe(customLine);
    await sheet.locator('.record-sent__actions .record-primary').click();

    // 数据库列表里点击句子也能朗读
    const item = page.locator('.record-history__item');
    await expect(item).toContainText(customLine);
    await expect(item).toHaveAttribute('data-dialect', 'chongqing');
    const beforeCount = await page.evaluate(() => window.__speechState.spoken.length);
    await item.locator('.record-history__speak').click();
    await expect
      .poll(() => page.evaluate(() => window.__speechState.spoken.length))
      .toBe(beforeCount + 1);
    const lastSpeech = await page.evaluate(() => window.__speechState.spoken.at(-1));
    expect(lastSpeech.text).toBe(customLine);
    expect(lastSpeech.lang).toBe('zh-CN');
  });
});
