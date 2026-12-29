import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  YAOHUD_YINGSHI_KEY,
  buildCmsUrl,
  createSourceId,
  fetchYaohudYingshiDetail,
  isDirectVideoUrl,
  isYaohudDramaItem,
  loadSource,
  normalizeSourceUrl,
  parseCmsPayload,
  parseJsonFeed,
  parseSourcePayload,
  parseYaohudYingshiDetail,
  parseYaohudYingshiList,
  searchYaohudYingshi,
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

describe('妖狐影视接口（/api/v5/yingshi）解析', () => {
  it('列表解析保留序号并过滤非电视剧条目', () => {
    const list = parseYaohudYingshiList({
      code: 200,
      data: {
        list: [
          { n: 1, id: 90305, name: '庆余年 第二季', type: '国产剧', area: '中国大陆', pic: 'https://img.test/a.jpg' },
          { n: 2, id: 1001, name: '某综艺', type: '大陆综艺', area: '中国大陆' },
          { n: 3, id: 1002, name: '某电影', type: '动作片', area: '中国香港' },
          { n: 4, id: 1003, name: '某动漫', type: '国产动漫' },
          { n: 5, id: 1004, name: '清洁工（韩剧）', type: '韩剧', area: '韩国' },
          { n: 0, id: 1005, name: '无序号', type: '国产剧' },
        ],
      },
    });
    expect(list).toHaveLength(5);
    expect(list.filter(isYaohudDramaItem).map((item) => item.name)).toEqual([
      '庆余年 第二季',
      '清洁工（韩剧）',
    ]);
    expect(list[0]).toMatchObject({ n: 1, id: '90305', type: '国产剧', area: '中国大陆' });
    expect(list.find((item) => item.name === '清洁工（韩剧）')?.n).toBe(5);

    expect(isYaohudDramaItem({ name: '庆余年', type: '国产剧' })).toBe(true);
    expect(isYaohudDramaItem({ name: '综艺', type: '大陆综艺' })).toBe(false);
    expect(isYaohudDramaItem({ name: '脱口秀大会', type: '国产剧' })).toBe(false);
    expect(isYaohudDramaItem({ name: '某短剧', type: '短剧' })).toBe(false);
    expect(isYaohudDramaItem(null)).toBe(false);
  });

  it('详情解析生成带 m3u8 选集、地区标签与封面的剧集', () => {
    const show = parseYaohudYingshiDetail(
      {
        id: 90305,
        name: '庆余年 第二季',
        type: '国产剧',
        class: '剧情',
        area: '中国大陆',
        year: '2024',
        douban_score: '8.5',
        intro: '<p>范闲回归南庆</p>',
        pic: 'https://img.test/qyn.jpg',
        episodes: [
          { title: '第01集', url: 'https://cdn.test/1.m3u8', m3u8url: 'https://m3u8.yaohud.cn/?url=x' },
          { title: '第02集', url: 'http://cdn.test/2.m3u8' },
          { title: '无效', url: 'https://cdn.test/2.mp4' },
          { title: '', url: '' },
        ],
      },
      { id: 'yhys', name: '妖狐影视', url: 'https://api.yaohud.cn/api/v5/yingshi' },
    );
    expect(show).toBeTruthy();
    expect(show).toMatchObject({
      title: '庆余年 第二季',
      region: 'cn',
      regionLabel: '国产剧',
      source: 'yhys',
      sourceName: '妖狐影视',
      rating: 8.5,
      remotePoster: 'https://img.test/qyn.jpg',
      episodesCount: 2,
      isBuiltin: false,
    });
    expect(show.tags).toEqual(expect.arrayContaining(['国产剧', '剧情片']));
    expect(show.episodes).toEqual([
      { name: '第01集', url: 'https://cdn.test/1.m3u8' },
      { name: '第02集', url: 'http://cdn.test/2.m3u8' },
    ]);
    expect(show.synopsis).toBe('范闲回归南庆');

    const krShow = parseYaohudYingshiDetail(
      { id: 1, name: '清洁工', type: '韩剧', area: '韩国', episodes: [{ title: '第1集', url: 'https://cdn.test/a.m3u8' }] },
      { id: 'yhys', name: '妖狐影视' },
    );
    expect(krShow.region).toBe('kr');
    expect(krShow.regionLabel).toBe('韩剧');

    const ukShow = parseYaohudYingshiDetail(
      {
        id: 7,
        name: '雾都测试',
        type: '英国剧',
        class: '欧美剧',
        area: '英国',
        episodes: [{ title: '第1集', url: 'https://cdn.test/uk.m3u8' }],
      },
      { id: 'yhys', name: '妖狐影视' },
    );
    expect(ukShow.regionLabel).toBe('英剧');
    expect(ukShow.tags.filter((tag) => ['国产剧', '韩剧', '日剧', '美剧', '英剧', '其他'].includes(tag))).toEqual([
      '英剧',
    ]);
    expect(ukShow.tags).not.toContain('其他');

    const thaiShow = parseYaohudYingshiDetail(
      {
        id: 8,
        name: '曼谷测试',
        type: '泰国剧',
        class: '爱情',
        area: '泰国',
        episodes: [{ title: '第1集', url: 'https://cdn.test/th.m3u8' }],
      },
      { id: 'yhys', name: '妖狐影视' },
    );
    expect(thaiShow.regionLabel).toBe('其他');
    expect(thaiShow.tags[0]).toBe('其他');
    expect(thaiShow.tags.filter((tag) => ['国产剧', '韩剧', '日剧', '美剧', '英剧', '其他'].includes(tag))).toEqual([
      '其他',
    ]);

    // 没有可播放的选集时不生成条目
    expect(parseYaohudYingshiDetail({ name: '空剧', episodes: [] }, {})).toBeNull();
    expect(parseYaohudYingshiDetail(null, {})).toBeNull();
  });
});

describe('妖狐影视直连搜索与详情获取', () => {
  it('searchYaohudYingshi 直接请求接口并按电视剧过滤，不携带 page 参数', async () => {
    const calls = [];
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      calls.push(url);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: 'success',
          data: {
            source: { id: 1, name: '鸿牛影视' },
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
              { n: 2, id: 2001, name: '某综艺', type: '大陆综艺', area: '中国大陆' },
              { n: 3, id: 2002, name: '清洁工', type: '韩剧', area: '韩国', year: '2024' },
              { n: 4, id: 2003, name: '美剧测试', type: '美国剧', area: '美国' },
            ],
          },
        }),
      };
    };
    const items = await searchYaohudYingshi('庆余年', { fetchImpl });
    expect(calls).toHaveLength(1);
    const url = calls[0];
    expect(url.searchParams.get('key')).toBe(YAOHUD_YINGSHI_KEY);
    expect(url.searchParams.get('msg')).toBe('庆余年');
    expect(url.searchParams.get('source')).toBe('1');
    expect(url.searchParams.has('page')).toBe(false);
    expect(items.map((item) => item.name)).toEqual(['庆余年 第二季', '清洁工', '美剧测试']);
    expect(items[0]).toMatchObject({
      n: 1,
      source: 1,
      sourceName: '鸿牛影视',
      query: '庆余年',
      type: '国产剧',
    });
  });

  it('主站没有结果时切换备用资源站，全部失败时抛出错误', async () => {
    const calls = [];
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      calls.push(url.searchParams.get('source'));
      if (url.searchParams.get('source') === '1') {
        return {
          ok: true,
          status: 200,
          json: async () => ({ code: 404, msg: '没有找到相关数据', data: null }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          data: {
            source: { id: 3, name: '悠悠影院' },
            list: [{ n: 2, id: 88, name: '备用站剧集', type: '日剧', area: '日本' }],
          },
        }),
      };
    };
    const items = await searchYaohudYingshi('备用', { fetchImpl });
    expect(calls).toEqual(['1', '3']);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      n: 2,
      source: 3,
      sourceName: '悠悠影院',
      name: '备用站剧集',
    });

    const failingFetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(searchYaohudYingshi('备用', { fetchImpl: failingFetch })).rejects.toThrow(
      'HTTP 503',
    );
    await expect(searchYaohudYingshi('   ', { fetchImpl: failingFetch })).resolves.toEqual([]);
  });

  it('fetchYaohudYingshiDetail 按序号取详情，标题不一致时改用标题重新获取', async () => {
    const calls = [];
    const goodDetail = {
      code: 200,
      data: {
        id: 90305,
        name: '庆余年 第二季',
        type: '国产剧',
        class: '剧情',
        area: '中国大陆',
        year: '2024',
        douban_score: '8.5',
        intro: '范闲回归南庆',
        pic: 'https://img.test/qyn.jpg',
        episodes: [{ title: '第01集', url: 'https://cdn.test/1.m3u8' }],
      },
    };
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      calls.push({
        msg: url.searchParams.get('msg'),
        n: url.searchParams.get('n'),
        source: url.searchParams.get('source'),
        key: url.searchParams.get('key'),
      });
      const msg = url.searchParams.get('msg');
      const n = url.searchParams.get('n');
      if (
        n === '1' &&
        (msg === '庆余年' || msg === '庆余年 第二季')
      ) {
        return { ok: true, status: 200, json: async () => goodDetail };
      }
      if (msg === '庆余年' && n === '5') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            code: 200,
            data: {
              id: 1,
              name: '别的剧',
              type: '国产剧',
              episodes: [{ title: '第1集', url: 'https://cdn.test/x.m3u8' }],
            },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ code: 404, msg: '没有找到', data: null }),
      };
    };

    const show = await fetchYaohudYingshiDetail(
      { n: 1, id: '90305', name: '庆余年 第二季', source: 1, sourceName: '鸿牛影视', query: '庆余年' },
      { fetchImpl },
    );
    expect(calls[0]).toEqual({ msg: '庆余年', n: '1', source: '1', key: YAOHUD_YINGSHI_KEY });
    expect(show).toMatchObject({
      title: '庆余年 第二季',
      regionLabel: '国产剧',
      source: 'yhys',
      sourceName: '妖狐影视',
      episodesCount: 1,
      remotePoster: 'https://img.test/qyn.jpg',
    });
    expect(show.episodes).toEqual([{ name: '第01集', url: 'https://cdn.test/1.m3u8' }]);

    calls.length = 0;
    const retried = await fetchYaohudYingshiDetail(
      { n: 5, id: '2', name: '庆余年 第二季', source: 1, query: '庆余年' },
      { fetchImpl },
    );
    expect(calls.map((call) => `${call.msg}:${call.n}`)).toEqual(['庆余年:5', '庆余年 第二季:1']);
    expect(retried.title).toBe('庆余年 第二季');

    await expect(
      fetchYaohudYingshiDetail(
        { n: 1, name: '不存在的剧', source: 1, query: '不存在的剧' },
        { fetchImpl },
      ),
    ).rejects.toThrow('没有获取到该剧的播放资源');
    await expect(fetchYaohudYingshiDetail(null, { fetchImpl })).rejects.toThrow('缺少剧集信息');
  });
});
