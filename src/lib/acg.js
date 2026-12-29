// ZWL · 二次元照片形象接口（妖狐 acg/adaptive）
// 接口地址：https://api.yaohud.cn/api/acg/adaptive?key=...
// 接口可能直接返回图片流，或返回包含图片链接的 JSON / 文本；取到链接后缓存一周，刷新时自动更新。

import { YAOHUD_API_KEY } from './music';

export const ACG_IMAGE_ENDPOINT = 'https://api.yaohud.cn/api/acg/adaptive';
export const ACG_CACHE_KEY = 'peachy.v1.acg.image';
// 形象照片每周更新一次（7 天）
export const ACG_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;

const IMAGE_URL_RE = /^https?:\/\/[^\s"'<>]+$/i;
const MIN_IMAGE_URL_LENGTH = 12;
// 图片链接到期前提前 10 秒视为过期，避免展示即将失效的地址
const ACG_EXPIRY_MARGIN = 10 * 1000;

export function isImageUrl(value) {
  const text = String(value ?? '').trim();
  if (!text || text.length < MIN_IMAGE_URL_LENGTH) return false;
  if (!IMAGE_URL_RE.test(text)) return false;
  try {
    const parsed = new URL(text);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildAcgUrl({ key = YAOHUD_API_KEY, nonce } = {}) {
  const url = new URL(ACG_IMAGE_ENDPOINT);
  url.searchParams.set('key', String(key || ''));
  if (nonce !== undefined && nonce !== null && nonce !== '') {
    url.searchParams.set('t', String(nonce));
  }
  return url.toString();
}

function pickImageUrl(value, depth = 0) {
  if (value === null || value === undefined || depth > 5) return '';
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text) return '';
    if (isImageUrl(text)) return text;
    if ((text.startsWith('{') || text.startsWith('[')) && text.length <= 8000) {
      try {
        return pickImageUrl(JSON.parse(text), depth + 1);
      } catch {
        // 不是 JSON，继续按纯文本提取链接
      }
    }
    const match = text.match(/https?:\/\/[^\s"'<>]+/i);
    return match && isImageUrl(match[0].replace(/[),.;，。]+$/, ''))
      ? match[0].replace(/[),.;，。]+$/, '')
      : '';
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = pickImageUrl(item, depth + 1);
      if (found) return found;
    }
    return '';
  }
  if (typeof value === 'object') {
    const preferred = [
      'image_url',
      'imageUrl',
      'img_url',
      'imgUrl',
      'url',
      'image',
      'imgurl',
      'img',
      'pic',
      'cover',
      'src',
      'href',
      'link',
      'base_api_url',
      'baseApiUrl',
      'data',
      'result',
      'images',
      'urls',
    ];
    for (const key of preferred) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const found = pickImageUrl(value[key], depth + 1);
        if (found) return found;
      }
    }
    for (const nested of Object.values(value)) {
      if (nested && (typeof nested === 'string' || typeof nested === 'object')) {
        const found = pickImageUrl(nested, depth + 1);
        if (found) return found;
      }
    }
  }
  return '';
}

/**
 * 从接口返回的 JSON / 文本中提取二次元图片链接；失败或报错载荷返回空字符串
 */
export function extractAcgImageUrl(payload) {
  if (!payload) return '';
  if (typeof payload === 'object' && !Array.isArray(payload) && Number(payload.code) >= 400) {
    return '';
  }
  return pickImageUrl(payload, 0);
}

// 接口返回的图片链接带有 expire_seconds（约 180 秒）或 expire_time，用于到期自动刷新
export function extractAcgExpiresAt(payload, now = Date.now()) {
  if (!payload || typeof payload !== 'object') return 0;
  if (!Array.isArray(payload) && Number(payload.code) >= 400) return 0;
  let earliest = 0;
  const consider = (timestamp) => {
    if (!Number.isFinite(timestamp) || timestamp <= now) return;
    if (!earliest || timestamp < earliest) earliest = timestamp;
  };
  const visit = (value, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 3) return;
    if (Array.isArray(value)) {
      value.forEach((item) => visit(item, depth + 1));
      return;
    }
    const seconds = Number(
      value.expire_seconds ?? value.expires_in ?? value.expiresIn ?? value.expireSeconds ?? value.expire,
    );
    if (Number.isFinite(seconds) && seconds > 0) consider(now + seconds * 1000);
    if (typeof value.expire_time === 'string' && value.expire_time.trim()) {
      const text = value.expire_time.trim().replace(' ', 'T');
      let parsed = Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}+08:00`);
      if (!Number.isFinite(parsed)) parsed = Date.parse(text);
      consider(parsed);
    }
    Object.values(value).forEach((nested) => visit(nested, depth + 1));
  };
  visit(payload, 0);
  return earliest;
}

function getStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

/**
 * 读取缓存的形象照片链接
 * @returns {{ url: string, fetchedAt: number, expiresAt: number, fresh: boolean } | null}
 */
export function readAcgCache({ storage, now = Date.now(), freshOnly = false } = {}) {
  const store = getStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(ACG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const url = typeof parsed?.url === 'string' && isImageUrl(parsed.url) ? parsed.url : '';
    const fetchedAt = Number(parsed?.fetchedAt) || 0;
    const expiresAt = Number(parsed?.expiresAt) || 0;
    if (!url) return null;
    const fresh =
      fetchedAt > 0 &&
      now - fetchedAt < ACG_CACHE_TTL &&
      (!expiresAt || now < expiresAt - ACG_EXPIRY_MARGIN);
    if (freshOnly && !fresh) return null;
    return { url, fetchedAt, expiresAt, fresh };
  } catch {
    return null;
  }
}

export function writeAcgCache(url, { storage, now = Date.now(), expiresAt = 0 } = {}) {
  const store = getStorage(storage);
  if (!store || !isImageUrl(url)) return false;
  try {
    const expiry = Number(expiresAt) > now ? Math.min(Number(expiresAt), now + ACG_CACHE_TTL) : 0;
    const record = { url, fetchedAt: now, ...(expiry ? { expiresAt: expiry } : {}) };
    store.setItem(ACG_CACHE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

/**
 * 获取二次元照片形象链接：
 * - 命中一周内的缓存直接返回；
 * - 缓存过期 / 强制刷新时请求接口并从 JSON、文本或图片流中解析链接；
 * - 接口失败时回退到旧缓存，没有缓存则抛错（界面回退到本地 SVG 插画）。
 */
export async function getAcgImage({
  force = false,
  fetchImpl = globalThis.fetch,
  storage,
  now = Date.now(),
  timeoutMs = 12000,
  key = YAOHUD_API_KEY,
} = {}) {
  const cached = readAcgCache({ storage, now, freshOnly: false });
  if (cached && cached.fresh && !force) return cached.url;
  if (typeof fetchImpl !== 'function') {
    if (cached) return cached.url;
    throw new Error('当前环境不支持网络请求');
  }
  const requestUrl = buildAcgUrl({ key, nonce: now });
  let response;
  try {
    const signal =
      typeof AbortSignal !== 'undefined' && AbortSignal.timeout
        ? AbortSignal.timeout(timeoutMs)
        : undefined;
    response = await fetchImpl(requestUrl, {
      method: 'GET',
      headers: { Accept: 'application/json, text/plain, image/*, */*' },
      signal,
    });
  } catch {
    if (cached) return cached.url;
    throw new Error('形象接口网络连接失败，已使用本地插画');
  }
  if (!response || !response.ok) {
    if (cached) return cached.url;
    throw new Error(`形象接口请求失败（HTTP ${response?.status ?? '网络错误'}）`);
  }
  const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase();
  let found = '';
  let expiresAt = 0;
  if (contentType.startsWith('image/')) {
    // 接口直接返回图片流：把请求地址当作图片地址缓存
    found = requestUrl;
  } else {
    let text = '';
    try {
      text = String(await response.text()).trim();
    } catch {
      text = '';
    }
    let payload = text;
    if (text && (text.startsWith('{') || text.startsWith('['))) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }
    found = extractAcgImageUrl(payload);
    expiresAt = extractAcgExpiresAt(payload, now);
  }
  if (!found) {
    if (cached) return cached.url;
    throw new Error('形象接口暂时没有返回图片');
  }
  writeAcgCache(found, { storage, now, expiresAt });
  return found;
}
