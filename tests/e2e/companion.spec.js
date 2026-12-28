import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

async function readDbRecords(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('peachy-tv-db', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('records')) {
            db.close();
            indexedDB.deleteDatabase('peachy-tv-db');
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

test.describe('桃气 TV 入口选择与游戏 / 记录', () => {
  test('启动先出现粉蓝渐变圆形选择页，三个入口可进入', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.entry-choice')).toHaveCount(3);
    await expect(page.locator('.entry-choice__label')).toHaveText(['视频', '游戏', '记录']);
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
  });

  test('游戏页：卡通形象、底部入口、彩蛋告白与换装互动', async ({ page }) => {
    await page.goto('/');
    await page.locator('.entry-choice--game').click();

    const pet = page.locator('.game-stage-card [data-testid="pet-character"]');
    await expect(pet).toBeVisible();
    await expect(page.locator('.game-nav__item')).toHaveText(['首页', '换装', '设置']);
    await expect(page.locator('.game-voice-chip')).toBeVisible();

    // 点击形象会做出动作
    const beforeAction = await pet.getAttribute('data-action');
    await pet.locator('.pet-hit').click();
    await expect
      .poll(async () => pet.getAttribute('data-action'))
      .not.toBe('idle');
    expect(await pet.getAttribute('data-expression')).toBeTruthy();
    expect(beforeAction).toBeTruthy();

    // 说「王姜东」→ 我爱你 + 爱心
    await page.locator('.game-chip', { hasText: '王姜东' }).click();
    await expect(page.locator('.game-bubble')).toHaveText('我爱你');
    await expect(page.locator('.fx-heart').first()).toBeVisible();
    await expect(pet).toHaveAttribute('data-expression', 'love');

    // 换装页：换发型、服装、鞋子与环境会改变形象并触发反应
    await page.locator('.game-nav__item', { hasText: '换装' }).click();
    await expect(page.locator('.wardrobe-layout')).toBeVisible();
    await page.locator('.option-card[aria-label="发型"] .option-btn').nth(2).click();
    await expect(page.locator('.wardrobe-preview .pet')).toHaveAttribute('data-hair', 'short');
    await page.locator('.option-card[aria-label="服装"] .option-btn', { hasText: '淡青汉服' }).click();
    await expect(page.locator('.wardrobe-preview .pet')).toHaveAttribute('data-outfit', 'hanfu');
    await page.locator('.option-card[aria-label="鞋子"] .option-btn', { hasText: '酷黑马丁靴' }).click();
    await expect(page.locator('.wardrobe-preview .pet')).toHaveAttribute('data-shoes', 'boots');
    await page.locator('.option-card[aria-label="环境"] .option-btn', { hasText: '星空夜晚' }).click();
    const previewPet = page.locator('.wardrobe-preview .pet');
    await expect(previewPet).toHaveAttribute('data-expression', 'sleepy');
    await expect(previewPet).toHaveAttribute('data-action', 'wish');
    await expect(page.locator('.env')).toHaveAttribute('data-environment', 'night');

    // 设置页：至少 10 种音色可切换
    await page.locator('.game-nav__item', { hasText: '设置' }).click();
    const voices = page.locator('.voice-option');
    expect(await voices.count()).toBeGreaterThanOrEqual(10);
    await voices.nth(5).click();
    await expect(voices.nth(5)).toHaveClass(/is-active/);
    await expect(voices.nth(5)).toHaveAttribute('aria-checked', 'true');
  });

  test('播放音乐：先问听什么歌，不同曲风换不同服装与动作', async ({ page }) => {
    await page.route('**/itunes.apple.com/**', (route) => route.abort());
    await page.goto('/');
    await page.locator('.entry-choice--game').click();
    const pet = page.locator('.game-stage-card [data-testid="pet-character"]');

    await page.locator('.game-chip', { hasText: '播放音乐' }).click();
    await expect(page.locator('.game-bubble')).toContainText('想听什么歌曲呀');
    await expect(page.locator('.game-prompt')).toContainText('点歌中');

    // 古风歌曲 → 淡青旗袍 / 汉服 + 古风动作
    await page.locator('.game-chip', { hasText: '青花瓷' }).click();
    await expect(page.locator('.music-bar')).toBeVisible();
    await expect(pet).toHaveAttribute('data-outfit', /qipao|hanfu/);
    await expect(pet).toHaveAttribute('data-action', 'guofengDance');

    // 可爱歌曲 → 粉色 JK / 洛丽塔 + 可爱动作
    await page.locator('.game-chip', { hasText: '播放音乐' }).click();
    await expect(page.locator('.game-prompt')).toContainText('点歌中');
    await page.locator('.game-chip', { hasText: '小星星' }).click();
    await expect(pet).toHaveAttribute('data-outfit', /jk|lolita/);
    await expect(pet).toHaveAttribute('data-action', 'cuteDance');

    // 潮流歌曲 → 酷外套 + 耍酷动作
    await page.locator('.game-chip', { hasText: '播放音乐' }).click();
    await page.locator('.game-chip', { hasText: '双截棍' }).click();
    await expect(pet).toHaveAttribute('data-outfit', 'cool');
    await expect(pet).toHaveAttribute('data-action', 'coolDance');

    await page.locator('.music-bar__stop').click();
    await expect(page.locator('.music-bar')).toHaveCount(0);
  });

  test('记录页：天使娘与恶魔娘可写内容并寄到指定邮箱', async ({ page }) => {
    let payload = null;
    await page.route('**/formsubmit.co/**', async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: 'true', message: 'ok' }),
      });
    });
    await page.goto('/');
    await page.locator('.entry-choice--record').click();

    await expect(page.locator('.record-card')).toHaveCount(2);
    await expect(page.locator('.record-card--angel')).toContainText('天使娘');
    await expect(page.locator('.record-card--demon')).toContainText('恶魔娘');
    await expect(page.locator('.record-card .pet')).toHaveCount(2);

    await page.locator('.record-card--angel .record-write-btn').click();
    const sheet = page.locator('.record-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('h2')).toContainText('天使娘');
    await sheet.locator('#record-input').fill('今天吃到了超好吃的草莓蛋糕');
    await sheet.locator('.record-primary', { hasText: '发送' }).click();
    await expect(sheet.locator('.record-sent')).toContainText('已经寄出去啦');
    await expect(sheet.locator('.record-sent')).toContainText('15736514172@163.com');
    await expect(sheet.locator('.record-sent__db')).toContainText('已存入数据库');

    // 写好的内容已存入 IndexedDB 数据库
    await expect.poll(async () => (await readDbRecords(page)).length).toBe(1);
    const firstRows = await readDbRecords(page);
    expect(firstRows[0]).toMatchObject({
      target: 'angel',
      role: '天使娘',
      mood: '好心情',
      content: '今天吃到了超好吃的草莓蛋糕',
      emailStatus: 'sent',
      emailTo: '15736514172@163.com',
      channel: 'formsubmit',
    });

    await sheet.locator('.record-primary', { hasText: '完成' }).click();
    await expect(page.locator('.record-sheet')).toHaveCount(0);
    await expect(page.locator('.record-history')).toHaveAttribute('data-db-state', 'ready');
    const historyItem = page.locator('.record-history__item');
    await expect(historyItem).toHaveCount(1);
    await expect(historyItem).toContainText('今天吃到了超好吃的草莓蛋糕');
    await expect(historyItem).toHaveAttribute('data-email-status', 'sent');
    await expect(historyItem.locator('.record-history__tag')).toContainText('已存入数据库');
    expect(payload.message).toBe('今天吃到了超好吃的草莓蛋糕');
    expect(payload.name).toContain('天使娘');
    expect(payload.role).toBe('天使娘');

    // 恶魔娘 + 发送失败时：内容仍然先存入数据库，并提供 mailto 兜底
    await page.unroute('**/formsubmit.co/**');
    await page.route('**/formsubmit.co/**', (route) => route.abort());
    await page.locator('.record-card--demon .record-write-btn').click();
    const demonSheet = page.locator('.record-sheet');
    await expect(demonSheet.locator('h2')).toContainText('恶魔娘');
    await demonSheet.locator('#record-input').fill('今天排队排了好久，有点生气');
    await demonSheet.locator('.record-primary', { hasText: '发送' }).click();
    await expect(demonSheet.locator('.record-error')).toBeVisible();
    await expect(demonSheet.locator('.record-saved-note')).toContainText('已先存入数据库');
    const mailto = demonSheet.locator('.record-mailto');
    await expect(mailto).toBeVisible();
    expect(await mailto.getAttribute('href')).toContain('mailto:15736514172@163.com');

    await expect.poll(async () => (await readDbRecords(page)).length).toBe(2);
    const failedRows = await readDbRecords(page);
    expect(failedRows.find((item) => item.target === 'demon')).toMatchObject({
      content: '今天排队排了好久，有点生气',
      emailStatus: 'failed',
    });
    await demonSheet.locator('.record-ghost').click();
    const demonItem = page.locator('.record-history__item--demon');
    await expect(demonItem).toContainText('今天排队排了好久，有点生气');
    await expect(demonItem).toHaveAttribute('data-email-status', 'failed');
    await expect(demonItem.locator('.record-history__tag')).toContainText('邮件未寄出');
  });

  test('记录页：未激活时给出激活引导，重新发送后成功', async ({ page }) => {
    let calls = 0;
    await page.route('**/formsubmit.co/**', async (route) => {
      calls += 1;
      if (calls === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: 'false',
            message: "This form needs Activation. We've sent you an email containing an 'Activate Form' link.",
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: 'true', message: 'ok' }),
      });
    });
    await page.goto('/');
    await page.locator('.entry-choice--record').click();
    await expect(page.locator('.record-channel')).toHaveAttribute('data-channel', 'formsubmit');
    await page.locator('.record-card--angel .record-write-btn').click();
    const sheet = page.locator('.record-sheet');
    await sheet.locator('#record-input').fill('今天心情很好');
    await sheet.locator('.record-primary', { hasText: '发送' }).click();

    const activation = sheet.locator('.record-activation');
    await expect(activation).toBeVisible();
    await expect(activation).toContainText('ACTIVATE FORM');
    await expect(activation).toContainText('15736514172@163.com');
    await expect(activation.locator('a', { hasText: '打开 163 邮箱' })).toHaveAttribute(
      'href',
      'https://mail.163.com/',
    );
    await expect(sheet.locator('.record-saved-note')).toContainText('已先存入数据库');
    await expect.poll(async () => (await readDbRecords(page))[0]?.emailStatus).toBe('activation');

    await activation.locator('.record-copy--accent').click();
    await expect(sheet.locator('.record-sent')).toContainText('已经寄出去啦');
    expect(calls).toBe(2);
    // 重新发送只更新同一条记录的状态，不会重复写入数据库
    await expect.poll(async () => (await readDbRecords(page))[0]?.emailStatus).toBe('sent');
    expect(await readDbRecords(page)).toHaveLength(1);

    await sheet.locator('.record-primary', { hasText: '完成' }).click();
    await expect(page.locator('.record-history__item')).toHaveCount(1);
    await expect(page.locator('.record-history__item')).toHaveAttribute('data-email-status', 'sent');
  });

  test('记录页：配置 Web3Forms Access Key 后走快速直邮通道', async ({ page }) => {
    let payload = null;
    let formsubmitCalls = 0;
    await page.route('**/api.web3forms.com/**', async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Email sent successfully!' }),
      });
    });
    await page.route('**/formsubmit.co/**', async (route) => {
      formsubmitCalls += 1;
      await route.abort();
    });
    await page.goto('/');
    await page.locator('.entry-choice--record').click();

    await page.locator('.record-channel__toggle').click();
    const keyInput = page.locator('#record-mail-key');
    await expect(keyInput).toBeVisible();
    await keyInput.fill('test-access-key-123');
    await page.locator('.record-channel__form .record-primary').click();
    await expect(page.locator('.record-channel')).toHaveAttribute('data-channel', 'web3forms');
    await expect(page.locator('.record-channel__status')).toContainText('Web3Forms');

    await page.locator('.record-card--demon .record-write-btn').click();
    const sheet = page.locator('.record-sheet');
    await expect(sheet.locator('.record-channel-pill')).toContainText('Web3Forms');
    await sheet.locator('#record-input').fill('今天排队太久啦');
    await sheet.locator('.record-primary', { hasText: '发送' }).click();
    await expect(sheet.locator('.record-sent')).toContainText('已经寄出去啦');
    expect(payload).not.toBeNull();
    expect(payload.access_key).toBe('test-access-key-123');
    expect(payload.message).toBe('今天排队太久啦');
    expect(payload.name).toContain('恶魔娘');
    expect(formsubmitCalls).toBe(0);
    await expect.poll(async () => (await readDbRecords(page))[0]?.channel).toBe('web3forms');
    expect((await readDbRecords(page))[0]).toMatchObject({
      target: 'demon',
      content: '今天排队太久啦',
      emailStatus: 'sent',
      channel: 'web3forms',
    });
  });

  test('记录页：记录持久化在 IndexedDB，并可导出文件、删除与清空', async ({ page }) => {
    await page.route('**/formsubmit.co/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: 'true', message: 'ok' }),
      });
    });
    await page.goto('/');
    await page.locator('.entry-choice--record').click();
    const history = page.locator('.record-history');
    await expect(history).toHaveAttribute('data-db-state', 'ready');
    await expect(page.locator('.record-history__empty')).toContainText('还没有记录');
    await expect(page.locator('.record-db-bar__name')).toContainText('peachy-tv-db / records');

    await page.locator('.record-card--angel .record-write-btn').click();
    const sheet = page.locator('.record-sheet');
    await expect(sheet.locator('.record-db-pill')).toContainText('存入数据库');
    await sheet.locator('#record-input').fill('写进数据库的第一条记录');
    await sheet.locator('.record-primary', { hasText: '发送' }).click();
    await expect(sheet.locator('.record-sent__db')).toContainText('已存入数据库');
    await sheet.locator('.record-primary', { hasText: '完成' }).click();
    await expect(page.locator('.record-history__item')).toContainText('写进数据库的第一条记录');

    // 刷新页面后重新从数据库读取，记录仍然存在
    await page.reload();
    await page.locator('.entry-choice--record').click();
    await expect(history).toHaveAttribute('data-db-state', 'ready');
    await expect(page.locator('.record-history__item')).toContainText('写进数据库的第一条记录');
    const rows = await readDbRecords(page);
    expect(rows).toHaveLength(1);
    expect(rows[0].content).toBe('写进数据库的第一条记录');

    // 导出文件
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('[aria-label="导出记录文件"]').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^peachy-records-\d{8}-\d{4}\.json$/);
    const exported = JSON.parse(readFileSync(await download.path(), 'utf8'));
    expect(exported.database).toBe('peachy-tv-db');
    expect(exported.table).toBe('records');
    expect(exported.total).toBe(1);
    expect(exported.records[0].content).toBe('写进数据库的第一条记录');

    // 删除单条记录
    await page.locator('.record-history__delete').click();
    await expect(page.locator('.record-history__item')).toHaveCount(0);
    await expect(page.locator('.record-history__empty')).toBeVisible();
    expect(await readDbRecords(page)).toHaveLength(0);

    // 再写一条并清空数据库
    await page.locator('.record-card--demon .record-write-btn').click();
    const demonSheet = page.locator('.record-sheet');
    await demonSheet.locator('#record-input').fill('准备被清空的记录');
    await demonSheet.locator('.record-primary', { hasText: '发送' }).click();
    await expect(demonSheet.locator('.record-sent')).toBeVisible();
    await demonSheet.locator('.record-primary', { hasText: '完成' }).click();
    await expect(page.locator('.record-history__item')).toHaveCount(1);
    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('[aria-label="清空数据库记录"]').click();
    await expect(page.locator('.record-history__item')).toHaveCount(0);
    expect(await readDbRecords(page)).toHaveLength(0);
  });
});
