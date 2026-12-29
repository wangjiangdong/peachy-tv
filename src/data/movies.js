import { ALL_CATEGORY_LABELS } from './catalog';

const BASE_URL = import.meta.env?.BASE_URL || '/';

export const MOVIE_FEED_FILE = `${BASE_URL}live-movies/movies.json`;
export const MOVIE_SOURCE_NAME = '多源电影';

function isValidMovie(movie) {
  return Boolean(
    movie &&
      typeof movie === 'object' &&
      typeof movie.id === 'string' &&
      typeof movie.title === 'string' &&
      Array.isArray(movie.episodes) &&
      movie.episodes.length > 0,
  );
}

export function normalizeMovieFeed(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('电影片库数据格式不正确');
  }
  const rawMovies = Array.isArray(payload.movies)
    ? payload.movies
    : Array.isArray(payload.catalog)
      ? payload.catalog
      : [];
  const seen = new Set();
  const movies = [];
  rawMovies.forEach((movie) => {
    if (!isValidMovie(movie) || seen.has(movie.id)) return;
    seen.add(movie.id);
    const tags = Array.isArray(movie.tags) ? movie.tags : [];
    movies.push({
      ...movie,
      region: 'movie',
      regionLabel: '电影',
      tags: Array.from(
        new Set(['电影', ...tags.filter((tag) => tag !== '电影' && ALL_CATEGORY_LABELS.includes(tag))]),
      ),
      moods: Array.isArray(movie.moods) && movie.moods.length > 0 ? movie.moods : ['电影'],
      episodesCount: Array.isArray(movie.episodes) ? movie.episodes.length : 1,
    });
  });
  if (movies.length === 0) {
    throw new Error('电影片库为空');
  }
  const sources = (Array.isArray(payload.sources) ? payload.sources : [])
    .filter((item) => item && typeof item.name === 'string' && item.name.trim())
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : item.name.trim(),
      name: item.name.trim(),
      api: typeof item.api === 'string' ? item.api : '',
      count: Number(item.count) || 0,
    }));
  return {
    source: typeof payload.source === 'string' ? payload.source : MOVIE_SOURCE_NAME,
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : '',
    sources,
    movies,
  };
}

export async function loadMovieFeed({ timeoutMs = 15000, signal } = {}) {
  const controller = new AbortController();
  let abortedByCaller = false;
  const handleAbort = () => {
    abortedByCaller = true;
    controller.abort();
  };
  if (signal) {
    if (signal.aborted) {
      abortedByCaller = true;
      controller.abort();
    } else {
      signal.addEventListener('abort', handleAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(MOVIE_FEED_FILE, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });
  } catch (error) {
    if (abortedByCaller) {
      const abortError = new Error('电影片库加载已取消');
      abortError.name = 'AbortError';
      throw abortError;
    }
    if (error?.name === 'AbortError') throw new Error('电影片库加载超时');
    throw new Error('电影片库加载失败，请检查网络');
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', handleAbort);
  }
  if (!response.ok) {
    throw new Error(`电影片库请求失败（HTTP ${response.status}）`);
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('电影片库数据格式不正确');
  }
  return normalizeMovieFeed(payload);
}

export function filterMovies(movies, { genre = '', query = '' } = {}) {
  const list = Array.isArray(movies) ? movies : [];
  const keyword = String(query ?? '').trim().toLowerCase();
  return list.filter((movie) => {
    const tags = Array.isArray(movie.tags) ? movie.tags : [];
    if (genre && !tags.includes(genre)) return false;
    if (!keyword) return true;
    const haystack = [movie.title, movie.subtitle, ...tags, ...(movie.moods ?? [])]
      .join(' ')
      .toLowerCase();
    return haystack.includes(keyword);
  });
}
