import { ALL_CATEGORY_LABELS, GENRE_CATEGORIES, REGION_CATEGORIES, hashString } from '../data/catalog.js';

export const BUILTIN_SOURCE_NAME = 'ZWL 演示片库';

const DIRECT_EXTENSIONS = ['.m3u8', '.mp4', '.webm', '.mov', '.m4v'];

const REGION_SYNONYMS = [
  [/韩国|韩剧|korea/i, ['韩剧']],
  [/中国(?!台湾|香港|澳门)|国产|大陆|内地|华语|china/i, ['国产剧']],
  [/日本|日剧|japan/i, ['日剧']],
  [/美国|美剧|usa|america/i, ['美剧', '美国剧']],
  [/英国|英剧|uk|britain/i, ['英国剧']],
  [/泰国|泰剧|thai/i, ['泰剧']],
  [/印度|印度剧|india/i, ['印度剧']],
  [/越南|越南剧|vietnam/i, ['越南剧']],
  [/法国|法剧|france/i, ['法国剧']],
  [/德国|德剧|germany/i, ['德国剧']],
  [/意大利|italy/i, ['意大利剧']],
  [/西班牙|spain/i, ['西班牙剧']],
  [/俄罗斯|苏联|russia/i, ['俄罗斯剧']],
  [/加拿大|canada/i, ['加拿大剧']],
  [/澳大利亚|澳洲|australia/i, ['澳大利亚剧']],
  [/巴西|brazil/i, ['巴西剧']],
];

function cleanText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizePlayUrl(raw, base) {
  const value = String(raw ?? '').trim();
  if (!value) return '';
  if (/^(javascript|data|file|blob):/i.test(value)) return '';
  try {
    const resolved = new URL(value, base);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return '';
    return resolved.toString();
  } catch {
    return '';
  }
}

export function isDirectVideoUrl(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.toLowerCase();
    return DIRECT_EXTENSIONS.some((ext) => path.endsWith(ext));
  } catch {
    return false;
  }
}

export function normalizeSourceUrl(input) {
  let value = String(input ?? '').trim();
  if (!value) throw new Error('请填写数据源地址');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.startsWith('/')) {
    value = `https://${value}`;
  }
  try {
    const base = typeof window !== 'undefined' ? window.location.href : 'http://localhost/';
    const parsed = new URL(value, base);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('unsupported');
    }
    return parsed.toString();
  } catch {
    throw new Error('地址格式不正确，请填写以 http(s):// 开头的链接');
  }
}

export function buildCmsUrl(sourceUrl) {
  const url = new URL(sourceUrl);
  if (!url.searchParams.has('ac')) url.searchParams.set('ac', 'videolist');
  if (!url.searchParams.has('pg')) url.searchParams.set('pg', '1');
  return url.toString();
}

function inferRegion(text) {
  const value = String(text ?? '');
  // 港台剧不归入国产剧；地区提示通常写在最前面，按最先出现的关键词判断
  const hits = [
    ['kr', value.search(/韩/)],
    ['cn', value.search(/中国(?!台湾|香港|澳门)|国产|大陆|内地|华语/)],
    ['jp', value.search(/日本|日剧|日影/)],
  ].filter(([, index]) => index >= 0);
  if (hits.length === 0) return 'other';
  hits.sort((a, b) => a[1] - b[1]);
  return hits[0][0];
}

function inferTags(text, region) {
  const raw = String(text ?? '');
  const tokens = raw
    .split(/[,，/、|｜\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const tags = new Set();

  tokens.forEach((token) => {
    if (ALL_CATEGORY_LABELS.includes(token)) tags.add(token);
    const withSuffix = `${token}片`;
    if (GENRE_CATEGORIES.includes(withSuffix)) tags.add(withSuffix);
    const withDrama = `${token}剧`;
    if (REGION_CATEGORIES.includes(withDrama)) tags.add(withDrama);
    if (/动漫|动画/.test(token)) tags.add('动画片');
    if (/纪录|记录/.test(token)) tags.add('纪录片');
    if (/综艺|真人秀|脱口秀|晚会|喜剧竞演/.test(token)) tags.add('综艺片');
    if (/少儿|儿童|亲子/.test(token)) tags.add('儿童片');
  });

  for (const [pattern, labels] of REGION_SYNONYMS) {
    if (pattern.test(raw)) labels.forEach((label) => tags.add(label));
  }

  if (region === 'kr') tags.add('韩剧');
  if (region === 'cn') tags.add('国产剧');
  if (region === 'jp') tags.add('日剧');

  return Array.from(tags);
}

function pickRegionLabel(tags, region) {
  if (region === 'kr') return '韩剧';
  if (region === 'cn') return '国产剧';
  if (region === 'jp') return '日剧';
  const regionTag = tags.find((tag) => REGION_CATEGORIES.includes(tag));
  return regionTag || '海外剧';
}

function createExternalShow({
  source,
  rawId,
  title,
  subtitle,
  tagsText,
  regionHint,
  year,
  rating,
  synopsis,
  episodes,
  poster,
  moods,
}) {
  const cleanTitle = cleanText(title) || '未命名影片';
  const region = inferRegion(`${regionHint ?? ''} ${tagsText ?? ''} ${cleanTitle}`);
  const tags = inferTags(`${regionHint ?? ''} ${tagsText ?? ''}`, region);
  const regionLabel = pickRegionLabel(tags, region);
  const displayTags = Array.from(new Set([regionLabel, ...tags])).filter(
    (tag) => tag && ALL_CATEGORY_LABELS.includes(tag),
  );
  const genreMoods = displayTags.filter((tag) => !REGION_CATEGORIES.includes(tag)).slice(0, 3);
  const epCount = Math.max(1, episodes.length);
  return {
    id: `ext-${source.id}-${rawId ?? hashString(`${cleanTitle}-${epCount}`)}`,
    title: cleanTitle,
    subtitle: String(subtitle || source.name || 'MY SOURCE').toUpperCase().slice(0, 30),
    region,
    regionLabel,
    tags: displayTags,
    moods: moods?.length ? moods : genreMoods.length > 0 ? genreMoods : [regionLabel || source.name],
    year: Number(year) || new Date().getFullYear(),
    episodesCount: epCount,
    rating: Number(rating) > 10 ? Number((Number(rating) / 10).toFixed(1)) : Number(rating) || 0,
    synopsis: cleanText(synopsis) || `来自「${source.name}」的片源，暂无简介。`,
    source: source.id,
    sourceName: source.name,
    isBuiltin: false,
    remotePoster: isValidHttpUrl(poster) ? poster : undefined,
    episodes,
  };
}

export function parseCmsPayload(payload, source) {
  const root = payload?.data && !Array.isArray(payload) ? payload.data : payload;
  const list = Array.isArray(root?.list) ? root.list : Array.isArray(root) ? root : null;
  if (!list) return [];
  const base = source.url;
  const items = [];

  list.slice(0, 300).forEach((item, index) => {
    const title = cleanText(item?.vod_name ?? item?.title);
    if (!title) return;
    const playGroups = String(item?.vod_play_url ?? '').split('$$$');
    const playFroms = String(item?.vod_play_from ?? '').split('$$$');
    let episodes = [];
    let bestScore = -1;
    playGroups.forEach((group, groupIndex) => {
      if (!group) return;
      const parsed = group
        .split('#')
        .map((segment) => {
          const parts = segment.split('$');
          const urlPart = parts.length > 1 ? parts.slice(1).join('$') : parts[0];
          const url = sanitizePlayUrl(urlPart, base);
          return url ? { name: cleanText(parts[0]) || '', url } : null;
        })
        .filter(Boolean)
        .slice(0, 200);
      if (parsed.length === 0) return;
      const from = String(playFroms[groupIndex] ?? '');
      const m3u8Count = parsed.filter((ep) => /\.m3u8(\?|#|$)/i.test(ep.url)).length;
      const httpsCount = parsed.filter((ep) => ep.url.startsWith('https://')).length;
      let score = 0;
      if (m3u8Count === parsed.length) score += 8;
      else if (m3u8Count > 0) score += 4;
      if (/m3u8/i.test(from)) score += 2;
      if (httpsCount === parsed.length) score += 2;
      if (score > bestScore) {
        bestScore = score;
        episodes = parsed.map((ep, epIndex) => ({
          name: ep.name || `第${epIndex + 1}集`,
          url: ep.url,
        }));
      }
    });
    if (episodes.length === 0) {
      const single = sanitizePlayUrl(item?.vod_play_url || item?.url, base);
      if (single) episodes = [{ name: '正片', url: single }];
    }
    if (episodes.length === 0) return;

    const classTokens = String(item?.vod_class ?? '')
      .split(/[,，/、|｜\s]+/)
      .map((token) => token.trim())
      .filter(Boolean);
    items.push(
      createExternalShow({
        source,
        rawId: item?.vod_id ?? index,
        title,
        subtitle: item?.vod_sub || item?.vod_en || source.name,
        tagsText: `${item?.type_name ?? ''} ${item?.vod_class ?? ''} ${item?.vod_area ?? ''}`,
        regionHint: `${item?.vod_area ?? ''} ${item?.type_name ?? ''}`,
        year: item?.vod_year,
        rating: item?.vod_score,
        synopsis: item?.vod_blurb || item?.vod_content,
        episodes,
        poster: item?.vod_pic,
        moods: classTokens.length > 0 ? classTokens.slice(0, 3) : undefined,
      }),
    );
  });

  return items;
}

function extractEpisodesFromJson(item, base) {
  const candidates = item?.episodes ?? item?.playlist ?? item?.sources ?? item?.urls;
  const episodes = [];
  if (Array.isArray(candidates)) {
    candidates.slice(0, 200).forEach((entry, index) => {
      if (typeof entry === 'string') {
        const url = sanitizePlayUrl(entry, base);
        if (url) episodes.push({ name: `第${episodes.length + 1}集`, url });
        return;
      }
      if (entry && typeof entry === 'object') {
        const url = sanitizePlayUrl(entry.url ?? entry.src ?? entry.link, base);
        if (url) {
          episodes.push({
            name: cleanText(entry.name ?? entry.title) || `第${episodes.length + 1}集`,
            url,
          });
        }
      }
    });
  }
  if (episodes.length === 0) {
    const single = sanitizePlayUrl(item?.url ?? item?.src ?? item?.link, base);
    if (single) episodes.push({ name: '正片', url: single });
  }
  return episodes;
}

export function parseJsonFeed(payload, source) {
  const root = payload?.data && !Array.isArray(payload) ? payload.data : payload;
  let list = null;
  if (Array.isArray(root)) list = root;
  else if (Array.isArray(root?.list)) list = root.list;
  else if (Array.isArray(root?.items)) list = root.items;
  else if (Array.isArray(root?.videos)) list = root.videos;
  if (!list) return [];

  const base = source.url;
  const items = [];
  list.slice(0, 300).forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const title = cleanText(item.title ?? item.name ?? item.vod_name);
    if (!title) return;
    const episodes = extractEpisodesFromJson(item, base);
    if (episodes.length === 0) return;
    const rawTags = Array.isArray(item.tags)
      ? item.tags.join(',')
      : Array.isArray(item.categories)
        ? item.categories.join(',')
        : item.tags ?? item.categories ?? item.genre ?? '';
    items.push(
      createExternalShow({
        source,
        rawId: item.id ?? index,
        title,
        subtitle: item.subtitle ?? item.en ?? item.original_title ?? source.name,
        tagsText: `${rawTags} ${item.type ?? ''} ${item.category ?? ''}`,
        regionHint: `${item.region ?? ''} ${item.area ?? ''} ${item.country ?? ''}`,
        year: item.year,
        rating: item.rating ?? item.score,
        synopsis: item.synopsis ?? item.description ?? item.intro,
        episodes,
        poster: item.poster ?? item.pic ?? item.cover,
        moods: Array.isArray(item.moods) ? item.moods.map(cleanText).filter(Boolean) : undefined,
      }),
    );
  });
  return items;
}

export function parseSourcePayload(payload, source) {
  const root = payload?.data && !Array.isArray(payload) ? payload.data : payload;
  const list = Array.isArray(root?.list) ? root.list : Array.isArray(root) ? root : Array.isArray(root?.items) ? root.items : null;
  if (!list) {
    throw new Error('没有在返回内容中找到片单列表');
  }
  if (list.length === 0) return { kind: 'json', items: [] };
  const looksLikeCms = Boolean(list[0] && (list[0].vod_name || list[0].vod_id || list[0].vod_play_url));
  return looksLikeCms
    ? { kind: 'cms', items: parseCmsPayload(payload, source) }
    : { kind: 'json', items: parseJsonFeed(payload, source) };
}

// ---------- 妖狐影视搜索接口（/api/v5/yingshi） ----------

export const YAOHUD_YINGSHI_API = 'https://api.yaohud.cn/api/v5/yingshi';

const YINGSHI_DRAMA_TYPE_RE =
  /韩剧|韩国剧|日剧|日本剧|国产剧|大陆剧|内地剧|港台剧|香港剧|台湾剧|欧美剧|美剧|美国剧|英国剧|泰国剧|泰剧|海外剧|新加坡剧|越南剧|印度剧/;

const YINGSHI_EXCLUDED_RE =
  /综艺|动漫|动画|漫画|伦理|倫理|福利|写真|情色|色情|擦边|体育|篮球|足球|赛事|短剧|漫剧|爽剧|微短剧|纪录|记录|音乐|演唱会|颁奖|晚会|游戏|直播|脱口秀|真人秀|发布会|解说|电影|伦理片|福利片|nba|cba/i;

/**
 * 判断妖狐影视列表条目是否为电视剧（过滤综艺、动漫、电影、体育、成人等内容）
 */
export function isYaohudDramaItem(item) {
  if (!item || typeof item !== 'object') return false;
  const title = cleanText(item.name);
  if (!title) return false;
  const type = cleanText(item.type);
  if (YINGSHI_EXCLUDED_RE.test(`${type} ${title}`)) return false;
  return YINGSHI_DRAMA_TYPE_RE.test(type);
}

/**
 * 解析妖狐影视搜索列表（data.list）
 */
export function parseYaohudYingshiList(payload) {
  const data = payload && typeof payload === 'object' ? payload.data : null;
  const list = Array.isArray(data?.list) ? data.list : Array.isArray(payload?.list) ? payload.list : [];
  return list
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const n = Math.floor(Number(item.n));
      const title = cleanText(item.name);
      if (!title || !Number.isFinite(n) || n <= 0) return null;
      return {
        n,
        id: item.id != null ? String(item.id) : '',
        name: title,
        type: cleanText(item.type),
        area: cleanText(item.area),
        year: cleanText(item.year),
        remarks: cleanText(item.remarks),
        pic: isValidHttpUrl(item.pic) ? item.pic : '',
      };
    })
    .filter(Boolean);
}

/**
 * 解析妖狐影视详情（built-in m3u8 episodes）为应用内剧集结构
 */
export function parseYaohudYingshiDetail(detail, source = {}) {
  if (!detail || typeof detail !== 'object') return null;
  const title = cleanText(detail.name);
  if (!title) return null;
  const base = source.url || YAOHUD_YINGSHI_API;
  const episodes = [];
  (Array.isArray(detail.episodes) ? detail.episodes : []).slice(0, 200).forEach((episode, index) => {
    const rawUrl = episode?.url || episode?.m3u8url || episode?.play_url || episode?.src || '';
    const url = sanitizePlayUrl(rawUrl, base);
    if (!url || !/\.m3u8(\?|#|$)/i.test(url)) return;
    episodes.push({
      name: cleanText(episode?.title ?? episode?.name) || `第${index + 1}集`,
      url,
    });
  });
  if (episodes.length === 0) return null;
  const area = cleanText(detail.area);
  const typeName = cleanText(detail.type);
  const className = cleanText(detail.class);
  const rating = Number(detail.douban_score ?? detail.score ?? 0);
  const moods = [className, typeName, area].filter(Boolean).slice(0, 3);
  return createExternalShow({
    source: {
      id: source.id || 'yhys',
      name: source.name || '妖狐影视',
      url: base,
    },
    rawId: detail.id,
    title,
    subtitle: cleanText(detail.subtitle) || source.name || 'YAOHUD',
    tagsText: `${typeName} ${className} ${area}`,
    regionHint: `${area} ${typeName}`,
    year: detail.year,
    rating,
    synopsis: detail.intro || detail.blurb || detail.content,
    episodes,
    poster: detail.pic,
    moods: moods.length > 0 ? moods : undefined,
  });
}

async function fetchJson(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json, text/plain, */*' },
      credentials: 'omit',
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('连接超时，请检查地址后重试');
    }
    throw new Error('连接失败，请检查网络，或确认该接口允许跨域访问（CORS）');
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new Error(`接口返回异常（HTTP ${response.status}）`);
  }
  const contentType = response.headers.get('content-type') || '';
  const text = (await response.text()).replace(/^\uFEFF/, '').trim();
  if (!text) throw new Error('接口返回了空内容');
  if (contentType.includes('text/html') || /^<!doctype html/i.test(text) || /^<html[\s>]/i.test(text)) {
    throw new Error('这个地址返回的是网页而不是 JSON 片单，请检查地址是否正确');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('接口返回的不是有效的 JSON 片单，请确认地址为苹果CMS接口或 JSON 片单');
  }
}

export function createSourceId() {
  return `src-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildDirectShow(source) {
  return {
    id: `ext-${source.id}-direct`,
    title: source.name,
    subtitle: 'DIRECT VIDEO',
    region: 'other',
    regionLabel: '我的片源',
    tags: ['我的片源'],
    moods: ['自定义直链'],
    year: new Date().getFullYear(),
    episodesCount: 1,
    rating: 0,
    synopsis: `来自「${source.name}」的视频直链。`,
    source: source.id,
    sourceName: source.name,
    isBuiltin: false,
    episodes: [{ name: '正片', url: source.url }],
  };
}

/**
 * 连接并解析数据源。直链直接生成单部影片；CMS/JSON 则执行网络请求并校验。
 */
export async function loadSource(source) {
  if (!source || !source.url) throw new Error('数据源信息不完整');
  const normalizedUrl = normalizeSourceUrl(source.url);
  const workingSource = { ...source, url: normalizedUrl };

  if (isDirectVideoUrl(normalizedUrl)) {
    return {
      kind: 'direct',
      normalizedUrl,
      items: [buildDirectShow(workingSource)],
    };
  }

  const payload = await fetchJson(normalizedUrl);
  const { kind, items } = parseSourcePayload(payload, workingSource);
  if (items.length === 0) {
    throw new Error('连接成功，但没有解析到可播放的内容');
  }
  return { kind, normalizedUrl, items: items.slice(0, 300) };
}

export function validateSourceDraft({ name, url }, existingSources = []) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) throw new Error('请给数据源起个名字');
  if (cleanName.length > 24) throw new Error('名称请控制在 24 个字以内');
  const cleanUrl = String(url ?? '').trim();
  if (!cleanUrl) throw new Error('请填写数据源地址');
  if (existingSources.some((source) => source.name === cleanName)) {
    throw new Error('已有同名数据源，请换一个名字');
  }
  return { name: cleanName, url: cleanUrl };
}

export { DIRECT_EXTENSIONS };
