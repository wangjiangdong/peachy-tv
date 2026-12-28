const BASE_URL = import.meta.env?.BASE_URL || '/';

export const LIVE_SOURCE_NAME = '量子资源';
export const LIVE_API_URL = 'http://cj.lziapi.com/api.php/provide/vod/from/lzm3u8';
export const LIVE_FEED_FILE = `${BASE_URL}live-feed/feed.json`;

function isValidShow(show) {
  return Boolean(
    show &&
      typeof show === 'object' &&
      typeof show.id === 'string' &&
      typeof show.title === 'string' &&
      Array.isArray(show.episodes) &&
      show.episodes.length > 0,
  );
}

function dedupeShows(...lists) {
  const seen = new Set();
  const result = [];
  lists.flat().forEach((show) => {
    if (!isValidShow(show) || seen.has(show.id)) return;
    seen.add(show.id);
    result.push(show);
  });
  return result;
}

export function normalizeLiveFeed(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('片源数据格式不正确');
  }
  const rawRegions = payload.regions && typeof payload.regions === 'object' ? payload.regions : {};
  const pickRegion = (key) => dedupeShows(Array.isArray(rawRegions[key]) ? rawRegions[key] : []);
  const regions = {
    kr: pickRegion('kr'),
    cn: pickRegion('cn'),
    jp: pickRegion('jp'),
  };
  const rawCatalog = Array.isArray(payload.catalog) ? payload.catalog : [];
  const catalog = dedupeShows(rawCatalog, regions.kr, regions.cn, regions.jp);
  if (catalog.length === 0) {
    throw new Error('片源数据为空');
  }
  Object.keys(regions).forEach((key) => {
    if (regions[key].length === 0) regions[key] = catalog;
  });
  const sources = (Array.isArray(payload.sources) ? payload.sources : [])
    .filter((item) => item && typeof item.name === 'string' && item.name.trim())
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : item.name,
      name: item.name.trim(),
      api: typeof item.api === 'string' ? item.api : '',
      count: Number(item.count) || 0,
    }));
  return {
    source: typeof payload.source === 'string' ? payload.source : LIVE_SOURCE_NAME,
    api: typeof payload.api === 'string' ? payload.api : '',
    sources: sources.length > 0 ? sources : [{ id: 'default', name: LIVE_SOURCE_NAME, api: '', count: catalog.length }],
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : '',
    regions,
    catalog,
  };
}

export function buildRegionGroups(feed) {
  if (!feed) return null;
  const all = Array.isArray(feed.catalog) ? feed.catalog : [];
  const pick = (key) => {
    const list = feed.regions?.[key];
    return Array.isArray(list) && list.length > 0 ? list : all;
  };
  return {
    kr: pick('kr'),
    cn: pick('cn'),
    jp: pick('jp'),
    all,
  };
}

export async function loadLiveFeed({ timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(LIVE_FEED_FILE, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('片源加载超时');
    }
    throw new Error('片源连接失败，请检查网络');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new Error(`片源请求失败（HTTP ${response.status}）`);
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('片源数据格式不正确');
  }
  return normalizeLiveFeed(payload);
}
