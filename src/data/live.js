import {
  ALL_CATEGORY_LABELS,
  REGION_CATEGORIES,
  isRegionLabel,
  normalizeRegionLabel,
} from './catalog';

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

function normalizeAlternates(show) {
  if (!Array.isArray(show.alternates) || show.alternates.length === 0) return show;
  const alternates = show.alternates
    .map((alt) => {
      if (!alt || typeof alt !== 'object') return null;
      const episodes = (Array.isArray(alt.episodes) ? alt.episodes : [])
        .filter((episode) => episode && typeof episode.url === 'string' && /\S/.test(episode.url))
        .map((episode) => ({
          name: typeof episode.name === 'string' ? episode.name : '',
          url: episode.url,
        }));
      if (episodes.length === 0) return null;
      return {
        source: typeof alt.source === 'string' ? alt.source : '',
        sourceName:
          typeof alt.sourceName === 'string' && alt.sourceName.trim()
            ? alt.sourceName.trim()
            : '备用线路',
        episodes,
      };
    })
    .filter(Boolean);
  if (alternates.length === 0) return show;
  return { ...show, alternates };
}

const FIXED_REGION_LABELS = { kr: '韩剧', cn: '国产剧', jp: '日剧' };

// 把快照里旧的地区标签统一归并到 国产剧 / 韩剧 / 日剧 / 美剧 / 英剧 / 其他
function normalizeShowRegions(show) {
  const region = FIXED_REGION_LABELS[show.region] ? show.region : 'other';
  const rawTags = Array.isArray(show.tags) ? show.tags : [];
  const tags = [];
  const addTag = (tag) => {
    if (tag && !tags.includes(tag)) tags.push(tag);
  };
  let otherLabel = '';
  rawTags.forEach((rawTag) => {
    const tag = String(rawTag ?? '').trim();
    if (!tag) return;
    if (REGION_CATEGORIES.includes(tag)) {
      if (tag !== '其他' && !otherLabel) otherLabel = tag;
      addTag(tag);
    } else if (ALL_CATEGORY_LABELS.includes(tag)) {
      addTag(tag);
    } else if (isRegionLabel(tag)) {
      const mapped = normalizeRegionLabel(tag);
      if (mapped !== '其他' && !otherLabel) otherLabel = mapped;
      addTag(mapped);
    }
  });
  let regionLabel;
  if (region !== 'other') {
    regionLabel = FIXED_REGION_LABELS[region];
  } else {
    const fromShow = normalizeRegionLabel(show.regionLabel);
    regionLabel = fromShow !== '其他' ? fromShow : otherLabel || '其他';
  }
  const genreTags = tags.filter((tag) => !REGION_CATEGORIES.includes(tag));
  return {
    ...show,
    region,
    regionLabel,
    tags: [regionLabel, ...genreTags],
  };
}

function dedupeShows(...lists) {
  const seen = new Set();
  const result = [];
  lists.flat().forEach((show) => {
    if (!isValidShow(show) || seen.has(show.id)) return;
    seen.add(show.id);
    result.push(normalizeAlternates(normalizeShowRegions(show)));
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
  // 同名剧集可能先出现在地区列表里，这里让 catalog 保留对应的备用线路信息
  const rawAltById = new Map();
  rawCatalog.forEach((show) => {
    if (show && typeof show.id === 'string' && Array.isArray(show.alternates)) {
      rawAltById.set(show.id, show.alternates);
    }
  });
  catalog.forEach((show) => {
    if (Array.isArray(show.alternates)) return;
    const alternates = rawAltById.get(show.id);
    if (Array.isArray(alternates) && alternates.length > 0) {
      const merged = normalizeAlternates({ ...show, alternates });
      if (merged.alternates) show.alternates = merged.alternates;
    }
  });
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
