import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { ALL_CATEGORY_LABELS, GENRE_CATEGORIES } from '../src/data/catalog';
import {
  MOVIE_FEED_FILE,
  filterMovies,
  loadMovieFeed,
  normalizeMovieFeed,
} from '../src/data/movies';

const MOVIE_FEED_PATH = path.resolve(process.cwd(), 'public', 'live-movies', 'movies.json');
const RAW_MOVIE_FEED = JSON.parse(fs.readFileSync(MOVIE_FEED_PATH, 'utf8'));
const MOVIE_FEED = normalizeMovieFeed(RAW_MOVIE_FEED);

function makeMovie(id, overrides = {}) {
  return {
    id,
    title: `电影${id}`,
    subtitle: '',
    region: 'movie',
    regionLabel: '电影',
    tags: ['电影', '动作片'],
    moods: ['动作'],
    year: 2026,
    episodesCount: 1,
    rating: 8,
    synopsis: '简介',
    source: 'movie-src',
    sourceName: '测试电影源',
    episodes: [{ name: '正片', url: 'https://cdn.example.com/movie.m3u8' }],
    ...overrides,
  };
}

describe('电影片库快照与工具', () => {
  it('电影快照包含可播放的电影、合法的题材标签与来源统计', () => {
    expect(RAW_MOVIE_FEED.updatedAt).toBeTruthy();
    expect(Number.isNaN(new Date(RAW_MOVIE_FEED.updatedAt).getTime())).toBe(false);
    expect(MOVIE_FEED.movies.length).toBeGreaterThan(20);
    expect(MOVIE_FEED.sources.length).toBeGreaterThan(0);
    expect(new Set(MOVIE_FEED.movies.map((movie) => movie.id)).size).toBe(MOVIE_FEED.movies.length);
    MOVIE_FEED.movies.forEach((movie) => {
      expect(movie.title.length).toBeGreaterThan(0);
      expect(movie.region).toBe('movie');
      expect(movie.regionLabel).toBe('电影');
      expect(movie.tags[0]).toBe('电影');
      expect(movie.tags.length).toBeGreaterThan(1);
      movie.tags
        .filter((tag) => tag !== '电影')
        .forEach((tag) => expect(ALL_CATEGORY_LABELS).toContain(tag));
      expect(movie.episodes.length).toBeGreaterThan(0);
      movie.episodes.forEach((episode) => {
        expect(episode.url).toMatch(/^https:\/\/.+\.m3u8(\?|#|$)/i);
      });
      expect(movie.episodesCount).toBe(movie.episodes.length);
    });
    // 至少覆盖动作、喜剧、爱情、科幻、剧情、悬疑等常见电影题材中的 4 个
    const coveredGenres = GENRE_CATEGORIES.filter(
      (label) => MOVIE_FEED.movies.filter((movie) => movie.tags.includes(label)).length > 0,
    );
    expect(coveredGenres.length).toBeGreaterThanOrEqual(4);
  });

  it('normalizeMovieFeed 过滤无效条目、去重并补齐电影标签与默认值', () => {
    const feed = normalizeMovieFeed({
      source: '测试',
      updatedAt: '2026-12-29T00:00:00.000Z',
      sources: [{ name: '来源A', api: 'https://a.test/api', count: 1 }, { name: '' }],
      movies: [
        makeMovie('a', { tags: ['动作片', '美国剧', '科幻片'], moods: [], regionLabel: '国产剧' }),
        makeMovie('a'),
        { id: 'bad', title: '没有选集', episodes: [] },
        makeMovie('b', { tags: ['电影', '悬疑片'] }),
      ],
    });
    expect(feed.movies.map((movie) => movie.id)).toEqual(['a', 'b']);
    expect(feed.movies[0]).toMatchObject({
      regionLabel: '电影',
      region: 'movie',
      tags: ['电影', '动作片', '科幻片'],
      moods: ['电影'],
    });
    expect(feed.sources).toEqual([{ id: '来源A', name: '来源A', api: 'https://a.test/api', count: 1 }]);
    expect(() => normalizeMovieFeed(null)).toThrow('格式不正确');
    expect(() => normalizeMovieFeed({ movies: [] })).toThrow('为空');
  });

  it('loadMovieFeed 读取快照并在失败时给出中文提示', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        source: '多源电影',
        updatedAt: '2026-12-29T00:00:00.000Z',
        sources: [],
        movies: [makeMovie('a')],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    try {
      const feed = await loadMovieFeed();
      expect(fetchMock).toHaveBeenCalledWith(MOVIE_FEED_FILE, expect.any(Object));
      expect(feed.movies).toHaveLength(1);

      fetchMock.mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({}) });
      await expect(loadMovieFeed()).rejects.toThrow('HTTP 404');

      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      await expect(loadMovieFeed()).rejects.toThrow('请检查网络');

      const abortError = new Error('aborted');
      abortError.name = 'AbortError';
      fetchMock.mockRejectedValueOnce(abortError);
      await expect(loadMovieFeed()).rejects.toThrow('超时');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('filterMovies 支持按题材与关键词组合筛选', () => {
    const movies = [
      makeMovie('a', { title: '星际电影测试', tags: ['电影', '科幻片', '动作片'] }),
      makeMovie('b', { title: '都市喜剧测试', tags: ['电影', '喜剧片'] }),
    ];
    expect(filterMovies(movies, { genre: '科幻片' }).map((movie) => movie.id)).toEqual(['a']);
    expect(filterMovies(movies, { query: '喜剧' }).map((movie) => movie.id)).toEqual(['b']);
    expect(filterMovies(movies, { genre: '科幻片', query: '星际' })).toHaveLength(1);
    expect(filterMovies(movies, { genre: '悬疑片' })).toHaveLength(0);
    expect(filterMovies(movies)).toHaveLength(2);
  });
});
