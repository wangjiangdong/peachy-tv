import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_CATEGORY_LABELS, REGION_CATEGORIES, getFeaturedShows, getFeedShows, getRankedRail, isRegionLabel } from '../src/data/catalog';
import { buildRegionGroups, normalizeLiveFeed } from '../src/data/live';

const FEED_PATH = path.resolve(process.cwd(), 'public', 'live-feed', 'feed.json');
const RAW_FEED = JSON.parse(fs.readFileSync(FEED_PATH, 'utf8'));
const FEED = normalizeLiveFeed(RAW_FEED);

function makeShow(id, overrides = {}) {
  return {
    id,
    title: `剧集${id}`,
    subtitle: '',
    region: 'kr',
    regionLabel: '韩剧',
    tags: ['韩剧', '爱情片'],
    moods: ['爱情'],
    year: 2026,
    episodesCount: 1,
    rating: 0,
    synopsis: '简介',
    source: 'lzi',
    sourceName: '量子资源',
    episodes: [{ name: '第1集', url: 'https://cdn.example.com/1.m3u8' }],
    ...overrides,
  };
}

describe('默认片源接口快照', () => {
  it('快照聚合了多个电视剧接口并包含三个地区与完整片库', () => {
    expect(typeof RAW_FEED.source).toBe('string');
    expect(RAW_FEED.source.length).toBeGreaterThan(0);
    expect(RAW_FEED.api).toMatch(/^https?:\/\//);
    expect(Array.isArray(RAW_FEED.sources)).toBe(true);
    expect(RAW_FEED.sources.length).toBeGreaterThan(0);
    RAW_FEED.sources.forEach((source) => {
      expect(typeof source.name).toBe('string');
      expect(source.api).toMatch(/^https?:\/\//);
      expect(source.count).toBeGreaterThan(0);
    });
    expect(Number.isNaN(new Date(RAW_FEED.updatedAt).getTime())).toBe(false);
    expect(FEED.regions.kr.length).toBeGreaterThanOrEqual(20);
    expect(FEED.regions.cn.length).toBeGreaterThanOrEqual(20);
    expect(FEED.regions.jp.length).toBeGreaterThanOrEqual(20);
    expect(FEED.catalog.length).toBeGreaterThanOrEqual(100);
    expect(new Set(FEED.catalog.map((show) => show.id)).size).toBe(FEED.catalog.length);
  });

  it('每部内容都有可播放的 https m3u8 选集，标签合法且不包含无关内容', () => {
    const blocked =
      /伦理|三级|情色|色情|探花|约操|做爱|性爱|中出|无码|有码|女优|丝袜|动漫|综艺|短剧|电影|解说/i;
    FEED.catalog.forEach((show) => {
      expect(typeof show.title).toBe('string');
      expect(show.title.length).toBeGreaterThan(0);
      expect(show.title).not.toMatch(blocked);
      expect(show.sourceName).not.toMatch(/森林资源|奥斯卡资源网|丝袜资源/);
      show.tags.forEach((tag) => expect(ALL_CATEGORY_LABELS).toContain(tag));
      expect(show.moods.length).toBeGreaterThan(0);
      expect(show.episodes.length).toBeGreaterThan(0);
      show.episodes.forEach((episode) => {
        expect(episode.url).toMatch(/^https:\/\/.+\.m3u8(\?|#|$)/i);
      });
      expect(show.episodesCount).toBe(show.episodes.length);
      expect(show.remotePoster).toMatch(/^https?:\/\//);
    });
  });

  it('多源聚合时同一部剧保留备用线路，供播放失败自动切换', () => {
    const withAlt = FEED.catalog.filter(
      (show) => Array.isArray(show.alternates) && show.alternates.length > 0,
    );
    expect(withAlt.length).toBeGreaterThan(0);
    withAlt.forEach((show) => {
      expect(show.alternates.length).toBeLessThanOrEqual(2);
      show.alternates.forEach((alt) => {
        expect(typeof alt.source).toBe('string');
        expect(typeof alt.sourceName).toBe('string');
        expect(alt.sourceName.length).toBeGreaterThan(0);
        expect(alt.source).not.toBe(show.source);
        expect(alt.episodes.length).toBeGreaterThan(0);
        expect(alt.episodes.length).toBeLessThanOrEqual(40);
        alt.episodes.forEach((episode) => {
          expect(episode.url).toMatch(/^https:\/\/.+\.m3u8(\?|#|$)/i);
        });
      });
    });
  });

  it('首页三个地区的内容分别带有对应的地区标签', () => {
    const catalogIds = new Set(FEED.catalog.map((show) => show.id));
    const expected = { kr: '韩剧', cn: '国产剧', jp: '日剧' };
    Object.entries(expected).forEach(([region, label]) => {
      FEED.regions[region].forEach((show) => {
        expect(catalogIds.has(show.id)).toBe(true);
        expect(show.region).toBe(region);
        expect(show.tags).toContain(label);
      });
    });
  });

  it('分类页的核心电视剧题材与六大地区都有真实内容', () => {
    const required = [
      '剧情片',
      '爱情片',
      '喜剧片',
      '犯罪片',
      '悬疑片',
      '动作片',
      '古装片',
      '历史片',
      '科幻片',
      '国产剧',
      '韩剧',
      '日剧',
      '美剧',
      '英剧',
      '其他',
    ];
    required.forEach((label) => {
      const count = FEED.catalog.filter((show) => show.tags.includes(label)).length;
      expect(count, `分类 ${label} 应有内容`).toBeGreaterThan(0);
    });
    // 电视剧的地区标签只能落到国产剧 / 韩剧 / 日剧 / 美剧 / 英剧 / 其他
    FEED.catalog.forEach((show) => {
      const regionTags = show.tags.filter((tag) => REGION_CATEGORIES.includes(tag) || isRegionLabel(tag));
      expect(regionTags.length, `${show.title} 缺少地区标签`).toBeGreaterThanOrEqual(1);
      expect(regionTags.every((tag) => REGION_CATEGORIES.includes(tag))).toBe(true);
      expect(REGION_CATEGORIES).toContain(show.regionLabel);
      expect(show.tags[0]).toBe(show.regionLabel);
    });
  });
});

describe('默认片源数据整理', () => {
  it('过滤无效条目、按 id 去重并补齐空地区', () => {
    const payload = {
      source: '量子资源',
      updatedAt: '2026-12-28T00:00:00.000Z',
      regions: {
        kr: [makeShow('a'), makeShow('a'), { id: 'bad' }],
        cn: [],
        jp: [],
      },
      catalog: [makeShow('a'), makeShow('b', { title: '另一部' }), { id: 'c', episodes: [] }],
    };
    const feed = normalizeLiveFeed(payload);
    expect(feed.catalog.map((show) => show.id)).toEqual(['a', 'b']);
    expect(feed.regions.kr.map((show) => show.id)).toEqual(['a']);
    // 地区列表为空时回退到完整片库
    expect(feed.regions.cn.map((show) => show.id)).toEqual(['a', 'b']);
    expect(feed.regions.jp.map((show) => show.id)).toEqual(['a', 'b']);

    const groups = buildRegionGroups(feed);
    expect(groups.kr).toHaveLength(1);
    expect(groups.all).toHaveLength(2);
    expect(buildRegionGroups(null)).toBeNull();
  });

  it('把旧快照里的地区标签统一归并到五大地区与其他', () => {
    const payload = {
      regions: {},
      catalog: [
        makeShow('us', { region: 'other', regionLabel: '美国剧', tags: ['美国剧', '美剧', '犯罪片'] }),
        makeShow('uk', { region: 'other', regionLabel: '英国剧', tags: ['英国剧', '剧情片'] }),
        makeShow('th', { region: 'other', regionLabel: '泰剧', tags: ['泰剧', '爱情片'] }),
        makeShow('os', { region: 'other', regionLabel: '海外剧', tags: ['悬疑片'] }),
        makeShow('kr2', { region: 'kr', regionLabel: '韩剧', tags: ['韩剧', '爱情片'] }),
      ],
    };
    const feed = normalizeLiveFeed(payload);
    const byId = Object.fromEntries(feed.catalog.map((show) => [show.id, show]));
    expect(byId.us).toMatchObject({ region: 'other', regionLabel: '美剧', tags: ['美剧', '犯罪片'] });
    expect(byId.uk).toMatchObject({ region: 'other', regionLabel: '英剧', tags: ['英剧', '剧情片'] });
    expect(byId.th).toMatchObject({ region: 'other', regionLabel: '其他', tags: ['其他', '爱情片'] });
    expect(byId.os).toMatchObject({ region: 'other', regionLabel: '其他', tags: ['其他', '悬疑片'] });
    expect(byId.kr2).toMatchObject({ region: 'kr', regionLabel: '韩剧', tags: ['韩剧', '爱情片'] });
    feed.catalog.forEach((show) => {
      show.tags.forEach((tag) => expect(ALL_CATEGORY_LABELS).toContain(tag));
    });
  });

  it('保留多片源备用线路并清洗掉无效的备用地址', () => {
    const payload = {
      regions: {},
      catalog: [
        makeShow('x', {
          alternates: [
            {
              source: 'alt',
              sourceName: '备用源',
              episodes: [
                { name: '第1集', url: 'https://cdn.example.com/x1.m3u8' },
                { name: '无效', url: '' },
              ],
            },
            { source: 'empty', sourceName: '空源', episodes: [] },
          ],
        }),
      ],
    };
    const feed = normalizeLiveFeed(payload);
    expect(feed.catalog[0].alternates).toHaveLength(1);
    expect(feed.catalog[0].alternates[0]).toMatchObject({
      source: 'alt',
      sourceName: '备用源',
    });
    expect(feed.catalog[0].alternates[0].episodes).toHaveLength(1);
    expect(feed.catalog[0].alternates[0].episodes[0].url).toBe('https://cdn.example.com/x1.m3u8');
  });

  it('缺少可用内容时抛出明确错误', () => {
    expect(() => normalizeLiveFeed(null)).toThrow('格式不正确');
    expect(() => normalizeLiveFeed({ catalog: [], regions: {} })).toThrow('为空');
  });

  it('首页推荐函数支持传入实时片库并按种子打乱', () => {
    const groups = buildRegionGroups(FEED);
    const custom = {
      kr: groups.kr,
      cn: groups.cn,
      jp: groups.jp,
      all: groups.all,
    };
    const featured = getFeaturedShows('kr', 123, custom);
    const feedShows = getFeedShows('kr', 123, custom);
    expect(featured).toHaveLength(3);
    expect(featured.every((show) => groups.kr.some((item) => item.id === show.id))).toBe(true);
    expect(feedShows).toHaveLength(groups.kr.length - 3);
    const ids = [...featured, ...feedShows].map((show) => show.id);
    expect(new Set(ids).size).toBe(groups.kr.length);
    const ranked = getRankedRail('kr', 0, 8, 123, custom);
    expect(ranked).toHaveLength(8);
    expect(ranked.some((show) => featured.some((item) => item.id === show.id))).toBe(false);
    expect(getFeaturedShows('kr', 456, custom).map((show) => show.id)).not.toEqual(
      featured.map((show) => show.id),
    );
  });
});
