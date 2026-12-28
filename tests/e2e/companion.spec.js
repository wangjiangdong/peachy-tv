import { test, expect } from '@playwright/test';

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
    await sheet.locator('.record-primary', { hasText: '完成' }).click();
    await expect(page.locator('.record-sheet')).toHaveCount(0);
    await expect(page.locator('.record-history__item')).toContainText('今天吃到了超好吃的草莓蛋糕');
    expect(payload['记录内容']).toBe('今天吃到了超好吃的草莓蛋糕');
    expect(payload['心情角色']).toContain('天使娘');

    // 恶魔娘 + 发送失败时提供 mailto 兜底
    await page.unroute('**/formsubmit.co/**');
    await page.route('**/formsubmit.co/**', (route) => route.abort());
    await page.locator('.record-card--demon .record-write-btn').click();
    const demonSheet = page.locator('.record-sheet');
    await expect(demonSheet.locator('h2')).toContainText('恶魔娘');
    await demonSheet.locator('#record-input').fill('今天排队排了好久，有点生气');
    await demonSheet.locator('.record-primary', { hasText: '发送' }).click();
    await expect(demonSheet.locator('.record-error')).toBeVisible();
    const mailto = demonSheet.locator('.record-mailto');
    await expect(mailto).toBeVisible();
    expect(await mailto.getAttribute('href')).toContain('mailto:15736514172@163.com');
  });
});
