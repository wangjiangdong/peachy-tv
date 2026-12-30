import { describe, expect, it, vi } from 'vitest';
import {
  AI_CATALOG,
  OMNIROUTE_GITHUB_URL,
  detectPlatform,
  getAi,
  getAiSavePath,
} from '../src/data/ais';
import {
  CHUANYU_DIALECT_IDS,
  CHUANYU_SCOLD_PHRASES,
  getChuanyuScoldPhrases,
} from '../src/data/dialects';
import {
  DEMON_SYSTEM_PROMPT,
  OMNIROUTE_BASE_URL,
  OMNIROUTE_STORAGE_KEY,
  ONLINE_AI_ENDPOINTS,
  askDemonAi,
  askOmniroute,
  askOnlineAi,
  buildOmnirouteChatUrl,
  hasCustomOmniroute,
  normalizeBaseUrl,
  parseOmnirouteReply,
  parseSongSuggestions,
  readOmnirouteConfig,
  writeOmnirouteConfig,
} from '../src/lib/omniroute';
import {
  RECORD_DOWNLOADS_KEY,
  RECORD_FAVORITES_KEY,
  buildAiDownloadRecord,
  clearAllDownloads,
  clearDialectFavorites,
  isAiDownloaded,
  isDialectFavorite,
  listAiDownloads,
  listDialectFavorites,
  removeAiDownload,
  removeDialectFavorite,
  resetRecordDownloadMemory,
  saveAiDownload,
  toggleDialectFavorite,
} from '../src/lib/recordDownloads';

function createStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe('ZWL：恶魔娘川渝骂人方言词条', () => {
  it('四川话 + 重庆话合并去重后至少 300 条，条条不重复', () => {
    expect(CHUANYU_DIALECT_IDS).toEqual(['sichuan', 'chongqing']);
    expect(CHUANYU_SCOLD_PHRASES.length).toBeGreaterThanOrEqual(300);
    const texts = CHUANYU_SCOLD_PHRASES.map((item) => item.text.trim());
    expect(new Set(texts).size).toBe(texts.length);
    expect(new Set(CHUANYU_SCOLD_PHRASES.map((item) => item.id)).size).toBe(
      CHUANYU_SCOLD_PHRASES.length,
    );
    CHUANYU_SCOLD_PHRASES.forEach((item) => {
      expect(['sichuan', 'chongqing']).toContain(item.dialectId);
      expect(['四川话', '重庆话']).toContain(item.dialect);
      expect(item.text.length).toBeGreaterThan(4);
    });
  });

  it('可按四川话 / 重庆话筛选词条', () => {
    const sichuan = getChuanyuScoldPhrases('sichuan');
    const chongqing = getChuanyuScoldPhrases('chongqing');
    expect(sichuan.length).toBeGreaterThanOrEqual(150);
    expect(chongqing.length).toBeGreaterThanOrEqual(150);
    expect(sichuan.length + chongqing.length).toBe(CHUANYU_SCOLD_PHRASES.length);
    expect(sichuan.every((item) => item.dialectId === 'sichuan')).toBe(true);
    expect(chongqing.every((item) => item.dialectId === 'chongqing')).toBe(true);
    expect(getChuanyuScoldPhrases('all')).toBe(CHUANYU_SCOLD_PHRASES);
  });
});

describe('ZWL：AI 连接目录', () => {
  it('OmniRoute 排在第一位并给出用途、链接、保存位置、内存与配置', () => {
    expect(AI_CATALOG.length).toBeGreaterThanOrEqual(4);
    expect(AI_CATALOG[0].id).toBe('omniroute');
    expect(AI_CATALOG[0].link).toBe(OMNIROUTE_GITHUB_URL);
    expect(OMNIROUTE_GITHUB_URL).toBe('https://github.com/cheaper-inference/OmniRoute');
    const ids = AI_CATALOG.map((ai) => ai.id);
    expect(new Set(ids).size).toBe(ids.length);
    AI_CATALOG.forEach((ai) => {
      expect(ai.name).toBeTruthy();
      expect(ai.tagline).toBeTruthy();
      expect(ai.summary.length).toBeGreaterThan(10);
      expect(ai.uses.length).toBeGreaterThanOrEqual(3);
      expect(ai.link).toMatch(/^https:\/\//);
      expect(ai.install.method).toBeTruthy();
      expect(ai.install.command).toBeTruthy();
      expect(ai.install.diskMb).toBeGreaterThan(0);
      expect(ai.install.memoryMb).toBeGreaterThan(0);
      expect(ai.install.memoryNote).toBeTruthy();
      expect(ai.install.savePaths.win).toBeTruthy();
      expect(ai.install.savePaths.mac).toBeTruthy();
      expect(ai.install.savePaths.linux).toBeTruthy();
      expect(ai.install.config.length).toBeGreaterThanOrEqual(3);
      expect(ai.install.files.length).toBeGreaterThanOrEqual(3);
    });
    const omniroute = getAi('omniroute');
    expect(omniroute.install.config.map((entry) => entry.value).join(' ')).toContain('20128');
    expect(omniroute.install.memoryMb).toBe(280);
    expect(getAiSavePath(omniroute, 'win')).toContain('omniroute');
    expect(getAiSavePath(omniroute, 'missing')).toBe(omniroute.install.savePaths.win);
    expect(getAi('missing')).toBeNull();
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0)')).toBe('win');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X)')).toBe('mac');
    expect(detectPlatform('Mozilla/5.0 (X11; Linux x86_64)')).toBe('linux');
  });
});

describe('ZWL：OmniRoute AI 接入', () => {
  it('规范化网关地址并读写本地配置', () => {
    expect(normalizeBaseUrl('')).toBe(OMNIROUTE_BASE_URL);
    expect(normalizeBaseUrl('http://localhost:20128')).toBe('http://localhost:20128/v1');
    expect(normalizeBaseUrl('http://localhost:20128/v1/')).toBe('http://localhost:20128/v1');
    expect(buildOmnirouteChatUrl('http://localhost:20128/v1')).toBe(
      'http://localhost:20128/v1/chat/completions',
    );
    expect(buildOmnirouteChatUrl('http://localhost:20128/v1/chat/completions')).toBe(
      'http://localhost:20128/v1/chat/completions',
    );

    const storage = createStorage();
    expect(readOmnirouteConfig(storage)).toEqual({
      baseUrl: OMNIROUTE_BASE_URL,
      apiKey: '',
      model: 'auto',
    });
    writeOmnirouteConfig({ apiKey: ' test-key ', model: 'auto/fast' }, storage);
    expect(JSON.parse(storage.getItem(OMNIROUTE_STORAGE_KEY))).toMatchObject({
      baseUrl: 'http://localhost:20128/v1',
      apiKey: 'test-key',
      model: 'auto/fast',
    });
    expect(readOmnirouteConfig(storage)).toEqual({
      baseUrl: 'http://localhost:20128/v1',
      apiKey: 'test-key',
      model: 'auto/fast',
    });
    expect(hasCustomOmniroute(storage)).toBe(true);
    expect(hasCustomOmniroute(createStorage())).toBe(false);
  });

  it('解析 OpenAI 兼容回复与歌单建议', () => {
    expect(DEMON_SYSTEM_PROMPT).toContain('通用');
    expect(DEMON_SYSTEM_PROMPT).toContain('DeepSeek');
    expect(DEMON_SYSTEM_PROMPT).not.toContain('川渝味');
    expect(DEMON_SYSTEM_PROMPT).toContain('不要主动骂人');
    expect(
      parseOmnirouteReply({ choices: [{ message: { content: ' 哼，才不理你呢 ' } }] }),
    ).toBe('哼，才不理你呢');
    expect(parseOmnirouteReply({ choices: [{ message: { content: [{ text: '你' }, { text: '好' }] } }] })).toBe(
      '你好',
    );
    expect(parseOmnirouteReply({ content: '直接内容' })).toBe('直接内容');
    expect(parseOmnirouteReply(null)).toBe('');

    expect(parseSongSuggestions('1. 晴天 - 周杰伦\n2. 《稻香》 周杰伦\n3. 孤勇者 陈奕迅\n4. 晴天 - 周杰伦', 4)).toEqual([
      { title: '晴天', artist: '周杰伦' },
      { title: '稻香', artist: '周杰伦' },
      { title: '孤勇者', artist: '陈奕迅' },
    ]);
    expect(parseSongSuggestions('以下是推荐歌单：\n- 小幸运 - 田馥甄', 2)).toEqual([
      { title: '小幸运', artist: '田馥甄' },
    ]);
    expect(parseSongSuggestions('', 3)).toEqual([]);
  });

  it('向 OmniRoute 的 /v1/chat/completions 发送模型与消息并返回文本', async () => {
    const calls = [];
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response(
        JSON.stringify({ choices: [{ message: { content: '哼，今天就先骂到这里！' } }] }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    const reply = await askOmniroute(
      [
        { role: 'system', content: DEMON_SYSTEM_PROMPT },
        { role: 'user', content: '今天好累' },
      ],
      { fetchImpl, storage: createStorage() },
    );
    expect(reply).toBe('哼，今天就先骂到这里！');
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('http://localhost:20128/v1/chat/completions');
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.headers['Content-Type']).toBe('application/json');
    expect(calls[0].init.headers.Authorization).toBeUndefined();
    const body = JSON.parse(calls[0].init.body);
    expect(body.model).toBe('auto');
    expect(body.stream).toBe(false);
    expect(body.messages).toHaveLength(2);
    expect(body.messages[0].content).toContain('恶魔娘');

    const storage = createStorage();
    writeOmnirouteConfig({ apiKey: 'secret-key' }, storage);
    await askOmniroute([{ role: 'user', content: '在吗' }], { fetchImpl, storage });
    expect(calls[1].init.headers.Authorization).toBe('Bearer secret-key');
  });

  it('网关不可用、返回异常或空内容时抛出中文错误', async () => {
    const storage = createStorage();
    await expect(
      askOmniroute([{ role: 'user', content: 'hi' }], {
        storage,
        fetchImpl: async () => {
          throw new TypeError('connection refused');
        },
      }),
    ).rejects.toThrow('OmniRoute');

    await expect(
      askOmniroute([{ role: 'user', content: 'hi' }], {
        storage,
        fetchImpl: async () =>
          new Response(JSON.stringify({ error: { message: 'no route available' } }), {
            status: 502,
            headers: { 'content-type': 'application/json' },
          }),
      }),
    ).rejects.toThrow('HTTP 502');

    await expect(
      askOmniroute([{ role: 'user', content: 'hi' }], {
        storage,
        fetchImpl: async () =>
          new Response(JSON.stringify({ choices: [{ message: { content: '' } }] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      }),
    ).rejects.toThrow('没有返回内容');
  });

  it('OmniRoute 不可用时自动切换免密钥在线 AI，无需本地部署', async () => {
    expect(ONLINE_AI_ENDPOINTS[0].url).toContain('ai-gateway.kilo.ai');
    expect(ONLINE_AI_ENDPOINTS.at(-1).url).toContain('text.pollinations.ai');
    const calls = [];
    const fetchImpl = vi.fn(async (url, init) => {
      const value = String(url);
      calls.push({ url: value, body: JSON.parse(init.body) });
      if (value.includes('localhost:20128')) throw new TypeError('connection refused');
      if (value.includes('ai-gateway.kilo.ai')) {
        return new Response(JSON.stringify({ choices: [{ message: { content: '在线 AI 回复' } }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (value.includes('text.pollinations.ai')) {
        return new Response(JSON.stringify({ choices: [{ message: { content: '备用 AI 回复' } }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      throw new Error('unexpected url');
    });

    const direct = await askDemonAi([{ role: 'user', content: '你好' }], {
      fetchImpl,
      storage: createStorage(),
      tryOmniroute: true,
    });
    expect(direct).toEqual({ reply: '在线 AI 回复', provider: 'kilo' });
    expect(calls[0].url).toBe('http://localhost:20128/v1/chat/completions');
    expect(calls[1].url).toBe(ONLINE_AI_ENDPOINTS[0].url);
    expect(calls[1].body.model).toBe(ONLINE_AI_ENDPOINTS[0].model);
    expect(calls[1].body.stream).toBe(true);
    expect(calls[1].body.messages).toEqual([{ role: 'user', content: '你好' }]);

    const failKilo = vi.fn(async (url) => {
      if (!String(url).includes('text.pollinations.ai')) throw new TypeError('failed');
      return new Response(JSON.stringify({ choices: [{ message: { content: '备用 AI 回复' } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const fallback = await askDemonAi([{ role: 'user', content: '你好' }], {
      fetchImpl: failKilo,
      storage: createStorage(),
      tryOmniroute: true,
    });
    expect(fallback).toEqual({ reply: '备用 AI 回复', provider: 'pollinations' });

    const omnirouteFirst = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'OmniRoute 回复' } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    const primary = await askDemonAi([{ role: 'user', content: '你好' }], {
      fetchImpl: omnirouteFirst,
      storage: createStorage(),
      tryOmniroute: true,
    });
    expect(primary).toEqual({ reply: 'OmniRoute 回复', provider: 'omniroute' });
    expect(omnirouteFirst).toHaveBeenCalledTimes(1);
  });

  it('在线 AI 返回限流 / 异常时给出中文错误，全部失败时合并提示', async () => {
    const rateLimited = vi.fn(async () =>
      new Response(JSON.stringify({ error: { message: 'Free limit reached' } }), {
        status: 402,
        headers: { 'content-type': 'application/json' },
      }),
    );
    await expect(
      askOnlineAi([{ role: 'user', content: 'hi' }], { fetchImpl: rateLimited, timeoutMs: 1500 }),
    ).rejects.toThrow('HTTP 402');

    const offline = vi.fn(async () => {
      throw new TypeError('offline');
    });
    await expect(
      askDemonAi([{ role: 'user', content: 'hi' }], {
        fetchImpl: offline,
        storage: createStorage(),
        timeoutMs: 1500,
      }),
    ).rejects.toThrow('AI 暂时连不上');
    expect(offline).toHaveBeenCalled();
    expect(offline.mock.calls.every(([url]) => !String(url).includes('localhost:20128'))).toBe(true);
  });

  it('在线 AI 流式输出逐字回调，并优先使用高速免推理模型', async () => {
    expect(ONLINE_AI_ENDPOINTS[0].model).toBe('upstage/solar-mini-4-5-free');
    const deltas = [];
    const calls = [];
    const sse = [
      'data: {"choices":[{"delta":{"role":"assistant"}}]}',
      '',
      'data: {"choices":[{"delta":{"reasoning":"thinking..."}}]}',
      '',
      'data: {"choices":[{"delta":{"content":"哼，"}}]}',
      '',
      'data: {"choices":[{"delta":{"content":"莫怄气！"}}]}',
      '',
      'data: [DONE]',
      '',
    ].join('\n');
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(sse, {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      });
    });
    const result = await askDemonAi([{ role: 'user', content: '好烦' }], {
      fetchImpl,
      storage: createStorage(),
      onDelta: (partial, meta) => deltas.push({ partial, provider: meta?.provider }),
    });
    expect(result).toEqual({ reply: '哼，莫怄气！', provider: 'kilo' });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(ONLINE_AI_ENDPOINTS[0].url);
    expect(calls[0].body.stream).toBe(true);
    expect(deltas.map((item) => item.partial)).toEqual(['哼，', '哼，莫怄气！']);
    expect(deltas[0].provider).toBe('kilo');
  });
});

describe('ZWL：我的下载（收藏方言 + 已下载 AI）', () => {
  it('收藏川渝方言、取消收藏并持久化', () => {
    const storage = createStorage();
    resetRecordDownloadMemory();
    const phrase = CHUANYU_SCOLD_PHRASES[0];
    expect(listDialectFavorites(storage)).toEqual([]);
    expect(isDialectFavorite(phrase.id, storage)).toBe(false);

    const afterSave = toggleDialectFavorite(phrase, storage);
    expect(afterSave).toHaveLength(1);
    expect(afterSave[0]).toMatchObject({
      id: phrase.id,
      text: phrase.text,
      dialectId: phrase.dialectId,
      dialect: phrase.dialect,
    });
    expect(isDialectFavorite(phrase.id, storage)).toBe(true);
    expect(JSON.parse(storage.getItem(RECORD_FAVORITES_KEY))).toHaveLength(1);

    const afterCancel = toggleDialectFavorite(phrase, storage);
    expect(afterCancel).toEqual([]);
    toggleDialectFavorite(phrase, storage);
    toggleDialectFavorite(CHUANYU_SCOLD_PHRASES[1], storage);
    expect(listDialectFavorites(storage)).toHaveLength(2);
    expect(removeDialectFavorite(phrase.id, storage)).toHaveLength(1);
    expect(clearDialectFavorites(storage)).toEqual([]);
    expect(listDialectFavorites(storage)).toEqual([]);
  });

  it('生成安装记录：包含保存位置、内存、配置与文件列表，并写入我的下载', () => {
    const storage = createStorage();
    const omniroute = getAi('omniroute');
    const now = new Date('2026-12-30T09:30:00.000Z');
    const record = buildAiDownloadRecord(omniroute, { platform: 'win', now });
    expect(record).toMatchObject({
      id: 'omniroute',
      aiId: 'omniroute',
      name: 'OmniRoute',
      platform: 'win',
      diskMb: 120,
      memoryMb: 280,
    });
    expect(record.savePath).toContain('omniroute');
    expect(record.memoryNote).toContain('内存');
    expect(record.config.length).toBeGreaterThanOrEqual(3);
    expect(record.files.length).toBe(omniroute.install.files.length);
    expect(record.files[0].path).toMatch(/omniroute|OmniRoute/);
    expect(record.installedAt).toBe(now.toISOString());
    expect(record.time).toBeTruthy();

    saveAiDownload(record, storage);
    expect(isAiDownloaded('omniroute', storage)).toBe(true);
    expect(listAiDownloads(storage)).toHaveLength(1);
    expect(listAiDownloads(storage)[0].savePath).toBe(record.savePath);
    expect(JSON.parse(storage.getItem(RECORD_DOWNLOADS_KEY))).toHaveLength(1);

    // 重新安装会替换旧记录而不是重复
    saveAiDownload({ ...record, installedAt: '2026-12-31T09:30:00.000Z' }, storage);
    expect(listAiDownloads(storage)).toHaveLength(1);
    expect(listAiDownloads(storage)[0].installedAt).toBe('2026-12-31T09:30:00.000Z');

    expect(removeAiDownload('omniroute', storage)).toEqual([]);
    expect(listAiDownloads(storage)).toEqual([]);
    expect(buildAiDownloadRecord(null)).toBeNull();
  });

  it('删除全部下载会清空收藏的方言与下载的 AI 文件记录', () => {
    const storage = createStorage();
    toggleDialectFavorite(CHUANYU_SCOLD_PHRASES[0], storage);
    saveAiDownload(buildAiDownloadRecord(getAi('omniroute'), { platform: 'mac' }), storage);
    saveAiDownload(buildAiDownloadRecord(getAi('ollama'), { platform: 'mac' }), storage);
    expect(listDialectFavorites(storage)).toHaveLength(1);
    expect(listAiDownloads(storage)).toHaveLength(2);
    expect(listAiDownloads(storage).find((item) => item.id === 'ollama').savePath).toContain(
      '/Applications/Ollama.app',
    );

    expect(clearAllDownloads(storage)).toBe(true);
    expect(listDialectFavorites(storage)).toEqual([]);
    expect(listAiDownloads(storage)).toEqual([]);
    expect(storage.getItem(RECORD_FAVORITES_KEY)).toBeNull();
    expect(storage.getItem(RECORD_DOWNLOADS_KEY)).toBeNull();
  });
});
