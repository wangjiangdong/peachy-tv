import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALL_CATEGORY_LABELS,
  BUILTIN_SHOWS,
  DEMO_VIDEOS,
  GENRE_CATEGORIES,
  REGION_CATEGORIES,
  REGION_GROUPS,
  REGION_TABS,
  createFeedSeed,
  filterShows,
  getDemoVideoSrc,
  getEpisodeList,
  getFeaturedShows,
  getFeedShows,
  getRankedRail,
  isRegionLabel,
  normalizeRegionLabel,
} from '../src/data/catalog';

const REQUIRED_CATEGORIES = [
  '动作片',
  '喜剧片',
  '爱情片',
  '科幻片',
  '恐怖片',
  '惊悚片',
  '犯罪片',
  '战争片',
  '剧情片',
  '悬疑片',
  '古装片',
  '历史片',
  '武侠片',
  '传记片',
  '音乐片',
  '动画片',
  '纪录片',
  '综艺片',
  '儿童片',
  '国产剧',
  '韩剧',
  '日剧',
  '美剧',
  '英剧',
  '其他',
];

describe('演示片库', () => {
  it('包含需求中列出的全部 25 个分类且没有重复', () => {
    REQUIRED_CATEGORIES.forEach((label) => {
      expect(ALL_CATEGORY_LABELS).toContain(label);
    });
    expect(new Set(ALL_CATEGORY_LABELS).size).toBe(ALL_CATEGORY_LABELS.length);
    expect(GENRE_CATEGORIES).toHaveLength(19);
    expect(REGION_CATEGORIES).toEqual(['国产剧', '韩剧', '日剧', '美剧', '英剧', '其他']);
    expect(ALL_CATEGORY_LABELS).toHaveLength(25);
    expect(ALL_CATEGORY_LABELS).not.toContain('美国剧');
    expect(ALL_CATEGORY_LABELS).not.toContain('英国剧');
    expect(ALL_CATEGORY_LABELS).not.toContain('泰剧');
  });

  it('地区标签只保留国产剧、韩剧、日剧、美剧、英剧，其余统一归为其他', () => {
    expect(normalizeRegionLabel('美国剧')).toBe('美剧');
    expect(normalizeRegionLabel('英国剧')).toBe('英剧');
    expect(normalizeRegionLabel('泰剧')).toBe('其他');
    expect(normalizeRegionLabel('印度剧')).toBe('其他');
    expect(normalizeRegionLabel('加拿大剧')).toBe('其他');
    expect(normalizeRegionLabel('巴西剧')).toBe('其他');
    expect(normalizeRegionLabel('海外剧')).toBe('其他');
    expect(normalizeRegionLabel('国产剧')).toBe('国产剧');
    expect(isRegionLabel('泰剧')).toBe(true);
    expect(isRegionLabel('剧情片')).toBe(false);

    const ukShow = BUILTIN_SHOWS.find((show) => show.title === '雾都谜案');
    expect(ukShow?.regionLabel).toBe('英剧');
    expect(ukShow?.tags[0]).toBe('英剧');
    expect(ukShow?.tags).toContain('悬疑片');
    const usShow = BUILTIN_SHOWS.find((show) => show.title === '星际漫游者');
    expect(usShow?.regionLabel).toBe('美剧');
    expect(usShow?.tags[0]).toBe('美剧');
    const otherShow = BUILTIN_SHOWS.find((show) => show.title === '曼谷心动法则');
    expect(otherShow?.regionLabel).toBe('其他');
    expect(otherShow?.tags[0]).toBe('其他');
    expect(otherShow?.tags).toContain('爱情片');
  });

  it('每部剧的标签都来自分类体系，并且每个分类至少有 2 部可看内容', () => {
    BUILTIN_SHOWS.forEach((show) => {
      expect(show.tags.length).toBeGreaterThan(0);
      show.tags.forEach((tag) => expect(ALL_CATEGORY_LABELS).toContain(tag));
      expect(show.synopsis.length).toBeGreaterThan(10);
      expect(show.episodesCount).toBeGreaterThan(0);
    });

    REQUIRED_CATEGORIES.forEach((label) => {
      const count = filterShows(BUILTIN_SHOWS, { genre: label }).length;
      const withRegion = label.endsWith('剧')
        ? filterShows(BUILTIN_SHOWS, { regionLabel: label }).length
        : 0;
      expect(Math.max(count, withRegion), `${label} 至少应有 2 部内容`).toBeGreaterThanOrEqual(2);
    });
  });

  it('剧集 ID 与剧名全局唯一', () => {
    const ids = BUILTIN_SHOWS.map((show) => show.id);
    const titles = BUILTIN_SHOWS.map((show) => show.title);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('首页默认以韩国偶像剧为主，并分为韩国剧 / 中国剧 / 日本剧三个剧场', () => {
    expect(REGION_TABS.map((tab) => tab.key)).toEqual(['kr', 'cn', 'jp']);
    const krFeed = getFeedShows('kr');
    expect(krFeed.length).toBeGreaterThanOrEqual(20);
    expect(krFeed.every((show) => show.region === 'kr')).toBe(true);
    expect(getFeaturedShows('kr').every((show) => show.region === 'kr')).toBe(true);
    expect(getFeedShows('kr').length).toBeGreaterThan(getFeedShows('cn').length);
    expect(getFeedShows('jp').every((show) => show.region === 'jp')).toBe(true);
  });

  it('榜单“换一批”会返回不同的一组且不包含顶部轮播', () => {
    const featured = new Set(getFeaturedShows('kr').map((show) => show.id));
    const first = getRankedRail('kr', 0);
    const second = getRankedRail('kr', 1);
    expect(first).toHaveLength(8);
    expect(second).toHaveLength(8);
    expect(first.every((show) => !featured.has(show.id))).toBe(true);
    expect(first.map((show) => show.id)).not.toEqual(second.map((show) => show.id));
    expect(new Set(first.map((show) => show.id)).size).toBe(first.length);
  });

  it('筛选可以同时按地区和题材生效', () => {
    const result = filterShows(BUILTIN_SHOWS, { regionLabel: '韩剧', genre: '爱情片' });
    expect(result.length).toBeGreaterThan(10);
    result.forEach((show) => {
      expect(show.tags).toContain('韩剧');
      expect(show.tags).toContain('爱情片');
    });
    expect(filterShows(BUILTIN_SHOWS, { regionLabel: '其他', genre: '武侠片' })).toHaveLength(0);
    expect(filterShows(BUILTIN_SHOWS, { regionLabel: '英剧' }).length).toBeGreaterThanOrEqual(2);
    expect(filterShows(BUILTIN_SHOWS, { query: '时间' }).map((show) => show.title)).toContain(
      '时间邮局',
    );
  });
});

describe('演示播放源', () => {
  it('全部使用本地示例短片，不依赖第三方视频地址', () => {
    const show = getFeaturedShows('kr')[0];
    expect(DEMO_VIDEOS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(DEMO_VIDEOS.map((item) => item.src)).size).toBe(DEMO_VIDEOS.length);
    expect(getDemoVideoSrc(show.id, 0)).toMatch(/^\/videos\/[a-z0-9-]+\.mp4$/);
    expect(getDemoVideoSrc(show.id, 1)).toMatch(/^\/videos\/[a-z0-9-]+\.mp4$/);
    expect(getDemoVideoSrc(show.id, 5)).toMatch(/^\/videos\/[a-z0-9-]+\.mp4$/);
    expect(getDemoVideoSrc(show.id, 0)).not.toBe(getDemoVideoSrc(show.id, 1));
  });

  it('每部剧都有对应的本地视频，且所有视频文件真实存在', () => {
    const publicDir = path.join(process.cwd(), 'public');
    const primaryClips = new Set();
    DEMO_VIDEOS.forEach((item) => {
      const file = path.join(publicDir, item.src.replace(/^\//, ''));
      expect(fs.existsSync(file), `缺少视频文件 ${item.src}`).toBe(true);
    });

    BUILTIN_SHOWS.forEach((show) => {
      const first = getDemoVideoSrc(show.id, 0);
      primaryClips.add(first);
      const episodes = getEpisodeList(show);
      expect(episodes).toHaveLength(show.episodesCount);
      episodes.forEach((episode) => {
        expect(episode.isDemo).toBe(true);
        expect(episode.src).toMatch(/^\/videos\/[a-z0-9-]+\.mp4$/);
        expect(DEMO_VIDEOS.some((item) => item.src === episode.src)).toBe(true);
      });
    });
    expect(primaryClips.size).toBeGreaterThanOrEqual(8);
  });

  it('同一部剧的对应视频保持稳定，集数递增时在短片池中依次轮换', () => {
    const show = BUILTIN_SHOWS[0];
    const first = getDemoVideoSrc(show.id, 0);
    const firstIndex = DEMO_VIDEOS.findIndex((item) => item.src === first);
    expect(firstIndex).toBeGreaterThanOrEqual(0);
    expect(getDemoVideoSrc(show.id, 0)).toBe(first);
    expect(getDemoVideoSrc(show.id, DEMO_VIDEOS.length)).toBe(first);
    expect(getDemoVideoSrc(show.id, 1)).toBe(
      DEMO_VIDEOS[(firstIndex + 1) % DEMO_VIDEOS.length].src,
    );
    const usedClips = new Set(BUILTIN_SHOWS.map((item) => getDemoVideoSrc(item.id, 0)));
    expect(usedClips.size).toBe(DEMO_VIDEOS.length);
  });

  it('每次生成随机种子可以打乱首页精选与推荐列表', () => {
    const seedA = 12345;
    const seedB = 67890;
    const heroA = getFeaturedShows('kr', seedA).map((show) => show.id);
    const heroB = getFeaturedShows('kr', seedB).map((show) => show.id);
    const feedA = getFeedShows('kr', seedA).map((show) => show.id);
    const feedB = getFeedShows('kr', seedB).map((show) => show.id);
    expect(heroA).not.toEqual(heroB);
    expect(feedA).not.toEqual(feedB);

    for (const seed of [1, 2, 3, 99, 2026]) {
      const hero = getFeaturedShows('kr', seed);
      const feed = getFeedShows('kr', seed);
      expect(hero).toHaveLength(3);
      expect(new Set([...hero, ...feed].map((show) => show.id)).size).toBe(
        REGION_GROUPS.kr.length,
      );
      const ranked = getRankedRail('kr', 0, 8, seed);
      expect(ranked).toHaveLength(8);
      const heroIds = new Set(hero.map((show) => show.id));
      expect(ranked.every((show) => !heroIds.has(show.id))).toBe(true);
    }

    // 不传种子时保持固定顺序，方便单元测试与旧数据复现
    expect(getFeaturedShows('kr').map((show) => show.id)).toEqual(
      REGION_GROUPS.kr.slice(0, 3).map((show) => show.id),
    );
    const seed = createFeedSeed();
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThan(0);
  });

  it('按剧集数量生成选集列表', () => {
    const show = BUILTIN_SHOWS[0];
    const episodes = getEpisodeList(show);
    expect(episodes).toHaveLength(show.episodesCount);
    expect(episodes[0]).toMatchObject({ index: 0, name: '第1集', isDemo: true });
    expect(episodes[episodes.length - 1].name).toBe(`第${show.episodesCount}集`);
  });

  it('外部数据源自带选集时优先使用真实地址', () => {
    const external = {
      id: 'ext-1',
      title: '外部剧集',
      episodesCount: 3,
      episodes: [
        { name: '正片', url: 'https://cdn.example.com/a.m3u8' },
        { name: '第2集', url: 'https://cdn.example.com/b.mp4' },
      ],
    };
    const episodes = getEpisodeList(external);
    expect(episodes).toHaveLength(2);
    expect(episodes[0]).toMatchObject({
      name: '正片',
      src: 'https://cdn.example.com/a.m3u8',
      isDemo: false,
    });
  });
});
