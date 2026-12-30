// ZWL · 记录页「我的下载」本地存储：收藏的川渝方言 + 已下载安装的 AI 文件记录

import { getAiSavePath } from '../data/ais';

export const RECORD_FAVORITES_KEY = 'peachy.v1.record.favorites';
export const RECORD_DOWNLOADS_KEY = 'peachy.v1.record.downloads';

const memoryStore = new Map();

function getStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function readJson(key, storage) {
  const store = getStorage(storage);
  if (store) {
    try {
      const raw = store.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
  return memoryStore.get(key) || [];
}

function writeJson(key, value, storage) {
  const store = getStorage(storage);
  if (store) {
    try {
      store.setItem(key, JSON.stringify(value));
      return;
    } catch {
      // 存储受限时退回内存
    }
  }
  memoryStore.set(key, value);
}

function sanitizeFavorite(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id ?? '').trim();
  const text = String(raw.text ?? '').trim();
  if (!id || !text) return null;
  const dialectId = raw.dialectId === 'chongqing' ? 'chongqing' : 'sichuan';
  const dialect = raw.dialect === '重庆话' || dialectId === 'chongqing' ? '重庆话' : '四川话';
  return {
    id,
    text: text.slice(0, 200),
    dialectId,
    dialect,
    savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : new Date().toISOString(),
  };
}

export function listDialectFavorites(storage) {
  const rows = readJson(RECORD_FAVORITES_KEY, storage);
  const seen = new Set();
  const list = [];
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const item = sanitizeFavorite(row);
    if (!item || seen.has(item.id)) return;
    seen.add(item.id);
    list.push(item);
  });
  return list;
}

export function isDialectFavorite(id, storage) {
  return listDialectFavorites(storage).some((item) => item.id === id);
}

export function toggleDialectFavorite(phrase, storage) {
  const item = sanitizeFavorite({ ...phrase, savedAt: new Date().toISOString() });
  if (!item) return listDialectFavorites(storage);
  const current = listDialectFavorites(storage);
  const exists = current.some((row) => row.id === item.id);
  const next = exists ? current.filter((row) => row.id !== item.id) : [item, ...current];
  writeJson(RECORD_FAVORITES_KEY, next, storage);
  return next;
}

export function removeDialectFavorite(id, storage) {
  const next = listDialectFavorites(storage).filter((item) => item.id !== id);
  writeJson(RECORD_FAVORITES_KEY, next, storage);
  return next;
}

export function clearDialectFavorites(storage) {
  writeJson(RECORD_FAVORITES_KEY, [], storage);
  return [];
}

function sanitizeDownload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const aiId = String(raw.aiId ?? raw.id ?? '').trim();
  const name = String(raw.name ?? '').trim();
  if (!aiId || !name) return null;
  const files = Array.isArray(raw.files)
    ? raw.files
        .map((file) => ({
          path: String(file?.path ?? '').trim(),
          sizeMb: Number(file?.sizeMb) > 0 ? Number(file.sizeMb) : 0,
        }))
        .filter((file) => file.path)
    : [];
  const config = Array.isArray(raw.config)
    ? raw.config
        .map((entry) => ({
          key: String(entry?.key ?? '').trim(),
          value: String(entry?.value ?? '').trim(),
        }))
        .filter((entry) => entry.key && entry.value)
    : [];
  return {
    id: aiId,
    aiId,
    name,
    version: String(raw.version ?? '').trim(),
    method: String(raw.method ?? '').trim(),
    command: String(raw.command ?? '').trim(),
    link: String(raw.link ?? '').trim(),
    platform: ['win', 'mac', 'linux'].includes(raw.platform) ? raw.platform : 'win',
    savePath: String(raw.savePath ?? '').trim(),
    diskMb: Number(raw.diskMb) > 0 ? Number(raw.diskMb) : 0,
    memoryMb: Number(raw.memoryMb) > 0 ? Number(raw.memoryMb) : 0,
    memoryNote: String(raw.memoryNote ?? '').trim(),
    config,
    files,
    installedAt: typeof raw.installedAt === 'string' ? raw.installedAt : new Date().toISOString(),
    time: String(raw.time ?? '').trim(),
  };
}

export function listAiDownloads(storage) {
  const rows = readJson(RECORD_DOWNLOADS_KEY, storage);
  const seen = new Set();
  const list = [];
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const item = sanitizeDownload(row);
    if (!item || seen.has(item.id)) return;
    seen.add(item.id);
    list.push(item);
  });
  return list;
}

export function isAiDownloaded(aiId, storage) {
  return listAiDownloads(storage).some((item) => item.id === aiId);
}

export function buildAiDownloadRecord(ai, { platform = 'win', now = new Date() } = {}) {
  if (!ai || !ai.install) return null;
  const savePath = getAiSavePath(ai, platform);
  const install = ai.install;
  const files = (install.files || []).map((file) => ({
    path: file.path,
    sizeMb: Number(file.sizeMb) > 0 ? Number(file.sizeMb) : 0,
  }));
  // 下载完成后把每一份文件落到保存位置（展示给用户看）
  const baseDir = savePath.split('（')[0].replace(/[\\/][^\\/]*$/, '') || savePath;
  const placedFiles = files.map((file) => ({
    path: `${baseDir}/${file.path}`.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^([A-Za-z]):\//, '$1:\\'),
    sizeMb: file.sizeMb,
  }));
  return sanitizeDownload({
    id: ai.id,
    aiId: ai.id,
    name: ai.name,
    version: install.version,
    method: install.method,
    command: install.command,
    link: ai.link,
    platform,
    savePath,
    diskMb: install.diskMb,
    memoryMb: install.memoryMb,
    memoryNote: install.memoryNote,
    config: install.config,
    files: placedFiles,
    installedAt: now.toISOString(),
    time: now.toLocaleString('zh-CN', { hour12: false }),
  });
}

export function saveAiDownload(record, storage) {
  const item = sanitizeDownload(record);
  if (!item) return listAiDownloads(storage);
  const current = listAiDownloads(storage).filter((row) => row.id !== item.id);
  const next = [item, ...current];
  writeJson(RECORD_DOWNLOADS_KEY, next, storage);
  return next;
}

export function removeAiDownload(aiId, storage) {
  const next = listAiDownloads(storage).filter((item) => item.id !== aiId);
  writeJson(RECORD_DOWNLOADS_KEY, next, storage);
  return next;
}

export function clearAiDownloads(storage) {
  writeJson(RECORD_DOWNLOADS_KEY, [], storage);
  return [];
}

// 删除我的下载里的全部内容：收藏的方言 + 下载的 AI 及其文件记录
export function clearAllDownloads(storage = null) {
  const store = getStorage(storage);
  clearDialectFavorites(storage);
  clearAiDownloads(storage);
  if (store) {
    try {
      store.removeItem(RECORD_FAVORITES_KEY);
      store.removeItem(RECORD_DOWNLOADS_KEY);
    } catch {
      // 忽略受限环境
    }
  } else {
    memoryStore.delete(RECORD_FAVORITES_KEY);
    memoryStore.delete(RECORD_DOWNLOADS_KEY);
  }
  return true;
}

export function resetRecordDownloadMemory() {
  memoryStore.clear();
}
