import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildCmsUrl,
  createSourceId,
  isDirectVideoUrl,
  loadSource,
  normalizeSourceUrl,
  parseCmsPayload,
  parseJsonFeed,
  parseSourcePayload,
  validateSourceDraft,
} from '../src/lib/sources';

const SOURCE = {
  id: 'src-test',
  name: '测试片源',
  url: 'https://api.example.com/api.php/provide/vod/',
  kind: 'cms',
  enabled: true,
};

const CMS_PAYLOAD = {
  code: 1,
  page: 1,
  list: [
    {
      vod_id: 101,
      vod_name: '测试韩剧',
      vod_pic: 'https://img.example.com/101.jpg',
      vod_score: '8.6',
      vod_year: '2026',
      type_name: '韩剧',
      vod_class: '爱情,喜剧',
      vod_area: '韩国',
      vod_content: '<p>一段&nbsp;精彩的故事</p>',
      vod_play_from: 'm3u8$$$mp4',
      vod_play_url:
        '第1集$https://cdn.example.com/1.m3u8#第2集$https://cdn.example.com/2.m3u8$$$第1集$https://cdn.example.com/1.mp4',
    },
    {
      vod_id: 102,
      vod_name: '没有播放地址的条目',
      type_name: '国产剧',
      vod_play_url: '',
    },
    {
      vod_id: 103,
      vod_name: '评分是百分制的国产剧',
      vod_score: 92,
      vod_year: 2025,
      type_name: '国产剧',
      vod_class: '古装 / 悬疑',
      vod_area: '中国大陆',
      vod_pic: '/upload/poster.jpg',
      vod_play_url: '正片$/upload/video/index.m3u8',
    },
  ],
};

describe('数据源解析', () => {
  it('解析苹果 CMS V10 片单：选集、分类、地区与简介', () => {
    const items = parseCmsPayload(CMS_PAYLOAD, SOURCE);
    expect(items).toHaveLength(2);
    const first = items[0];
    expect(first.title).toBe('测试韩剧');
    expect(first.region).toBe('kr');
    expect(first.regionLabel).toBe('韩剧');
    expect(first.tags).toEqual(expect.arrayContaining(['韩剧', '爱情片', '喜剧片']));
    expect(first.rating).toBe(8.6);
    expect(first.episodes).toHaveLength(2);
    expect(first.episodes[0]).toEqual({
      name: '第1集',
      url: 'https://cdn.example.com/1.m3u8',
    });
    expect(first.episodesCount).toBe(2);
    expect(first.synopsis).toBe('一段 精彩的故事');
    expect(first.remotePoster).toBe('https://img.example.com/101.jpg');
    expect(first.isBuiltin).toBe(false);
    expect(first.source).toBe('src-test');

    const second = items[1];
    expect(second.region).toBe('cn');
    expect(second.regionLabel).toBe('国产剧');
    expect(second.tags).toEqual(expect.arrayContaining(['国产剧', '古装片', '悬疑片']));
    expect(second.rating).toBe(9.2);
    expect(second.episodes[0].url).toBe('https://api.example.com/upload/video/index.m3u8');
    expect(second.remotePoster).toBeUndefined();
  });

  it('解析 JSON 片单：数组 / list / items 结构以及多种选集写法', () => {
    const payload = {
      list: [
        {
          title: '海边的风',
          region: '韩国',
          tags: ['爱情片', '剧情片'],
          moods: ['治愈'],
          episodes: [
            { name: '第1集', url: 'https://cdn.example.com/a.m3u8' },
            'https://cdn.example.com/b.mp4',
          ],
        },
        {
          name: '单集直链',
          area: '中国',
          tags: '古装,武侠',
          url: '/video/single.mp4',
        },
        { title: '没有地址的条目' },
      ],
    };
    const items = parseJsonFeed(payload, SOURCE);
    expect(items).toHaveLength(2);
    expect(items[0].title).toBe('海边的风');
    expect(items[0].regionLabel).toBe('韩剧');
    expect(items[0].episodes).toHaveLength(2);
    expect(items[0].episodes[1].name).toBe('第2集');
    expect(items[1].title).toBe('单集直链');
    expect(items[1].tags).toEqual(expect.arrayContaining(['国产剧', '古装片', '武侠片']));
    expect(items[1].episodes).toEqual([
      { name: '正片', url: 'https://api.example.com/video/single.mp4' },
    ]);

    expect(parseJsonFeed([{ title: '数组根', url: 'https://cdn.example.com/x.mp4' }], SOURCE)).toHaveLength(1);
    expect(parseJsonFeed({ data: [{ title: 'data 根', url: 'https://cdn.example.com/x.mp4' }] }, SOURCE)).toHaveLength(1);
  });

  it('自动识别苹果 CMS 与 JSON 片单，并拒绝无法识别的结构', () => {
    const cms = parseSourcePayload(CMS_PAYLOAD, SOURCE);
    expect(cms.kind).toBe('cms');
    expect(cms.items.length).toBe(2);

    const json = parseSourcePayload({
      list: [{ title: 'JSON 剧', url: 'https://cdn.example.com/a.mp4' }],
    }, SOURCE);
    expect(json.kind).toBe('json');
    expect(json.items).toHaveLength(1);

    expect(parseSourcePayload({ list: [] }, SOURCE)).toEqual({ kind: 'json', items: [] });
    expect(() => parseSourcePayload({ hello: 'world' }, SOURCE)).toThrow();
  });

  it('构造 CMS 请求地址时保留已有参数并补齐 ac 与 pg', () => {
    const url = buildCmsUrl('https://api.example.com/api.php/provide/vod/?ac=videolist&pg=2');
    expect(url).toContain('ac=videolist');
    expect(url).toContain('pg=2');
    const filled = buildCmsUrl('https://api.example.com/api.php/provide/vod/');
    expect(filled).toContain('ac=videolist');
    expect(filled).toContain('pg=1');
  });

  it('识别直链并规范化地址', () => {
    expect(isDirectVideoUrl('https://cdn.example.com/a.m3u8?token=1')).toBe(true);
    expect(isDirectVideoUrl('https://cdn.example.com/a.MP4')).toBe(true);
    expect(isDirectVideoUrl('https://cdn.example.com/api.php/provide/vod/')).toBe(false);
    expect(normalizeSourceUrl('example.com/feed.json')).toBe('https://example.com/feed.json');
    expect(normalizeSourceUrl('https://example.com/feed.json')).toBe('https://example.com/feed.json');
    expect(() => normalizeSourceUrl('')).toThrow('请填写数据源地址');
    expect(() => normalizeSourceUrl('ftp://example.com/a.mp4')).toThrow('http');
  });

  it('校验数据源名称与重复项', () => {
    expect(validateSourceDraft({ name: '  我的片源 ', url: ' https://a.com ' })).toEqual({
      name: '我的片源',
      url: 'https://a.com',
    });
    expect(() => validateSourceDraft({ name: '', url: 'https://a.com' })).toThrow('名字');
    expect(() =>
      validateSourceDraft({ name: '一个名字特别特别特别特别特别特别特别特别长的数据源', url: 'https://a.com' }),
    ).toThrow('24');
    expect(() => validateSourceDraft({ name: '合法', url: '' })).toThrow('地址');
    expect(() =>
      validateSourceDraft({ name: '我的片源', url: 'https://a.com' }, [{ name: '我的片源' }]),
    ).toThrow('同名');
    expect(createSourceId()).toMatch(/^src-/);
  });
});

describe('远程数据源加载', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('直链不发起网络请求，直接生成单集影片', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const result = await loadSource({
      id: 'src-direct',
      name: '短片',
      url: 'https://cdn.example.com/flower.mp4',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.kind).toBe('direct');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe('短片');
    expect(result.items[0].episodes[0].url).toBe('https://cdn.example.com/flower.mp4');
  });

  it('成功请求 JSON 片单并解析', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(CMS_PAYLOAD), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    const result = await loadSource(SOURCE);
    expect(result.kind).toBe('cms');
    expect(result.items).toHaveLength(2);
  });

  it('接口返回网页而不是 JSON 时给出明确提示', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<!doctype html><html><body>SPA fallback</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      ),
    );
    await expect(loadSource(SOURCE)).rejects.toThrow('网页而不是 JSON 片单');
  });

  it('处理 HTTP 错误、跨域失败与超时', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('oops', { status: 500 })));
    await expect(loadSource(SOURCE)).rejects.toThrow('HTTP 500');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(loadSource(SOURCE)).rejects.toThrow('CORS');

    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError));
    await expect(loadSource(SOURCE)).rejects.toThrow('超时');
  });

  it('连接成功但片单为空时提示没有可播放内容', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ list: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    await expect(loadSource(SOURCE)).rejects.toThrow('没有解析到可播放的内容');
  });
});
