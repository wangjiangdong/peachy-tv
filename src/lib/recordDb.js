// 桃气小伴 · 记录页：IndexedDB 数据库存储层
// 数据库：peachy-tv-db（版本 1），数据表（对象仓库）：records
// 主键：id；索引：byCreatedAt / byTarget / byEmailStatus
// 每条记录都是一个结构化文档：角色、心情、正文、时间、字数、邮件状态、发送通道等。

import { STORAGE_KEYS } from './theme';
import { RECORD_EMAIL, getRecordTarget } from './records';

export const RECORD_DB_NAME = 'peachy-tv-db';
export const RECORD_DB_VERSION = 1;
export const RECORD_STORE_NAME = 'records';
export const RECORD_FALLBACK_KEY = 'peachy.v1.records.db';
export const RECORD_MAX_LENGTH = 600;

const EMAIL_STATUSES = ['pending', 'sent', 'activation', 'failed'];
const CHANNELS = ['web3forms', 'formsubmit', 'mailto', 'email', 'manual'];
const memoryRecords = new Map();
let dbPromise = null;

const EMAIL_STATUS_LABELS = {
  pending: '正在寄往邮箱',
  sent: '已寄往邮箱',
  activation: '邮件待激活',
  failed: '邮件未寄出',
};

export function getEmailStatusLabel(status) {
  return EMAIL_STATUS_LABELS[status] || '已存入数据库';
}

function getStorage() {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined' || !localStorage) return null;
    return localStorage;
  } catch {
    return null;
  }
}

function toIso(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? value.toISOString() : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
  }
  if (typeof value === 'string' && value.trim()) {
    const direct = new Date(value);
    if (Number.isFinite(direct.getTime())) return direct.toISOString();
    const normalized = value.trim().replace(/\//g, '-').replace(/\s+/, 'T');
    const parsed = new Date(normalized);
    if (Number.isFinite(parsed.getTime())) return parsed.toISOString();
  }
  return null;
}

export function createRecordId(time = new Date()) {
  const date = time instanceof Date && Number.isFinite(time.getTime()) ? time : new Date();
  const random = Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  return `rec_${date.getTime().toString(36)}_${random}`;
}

export function sanitizeRecordEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const content =
    typeof raw.content === 'string' ? raw.content.trim().slice(0, RECORD_MAX_LENGTH) : '';
  if (!content) return null;

  const target = raw.target === 'demon' ? 'demon' : 'angel';
  const info = getRecordTarget(target);
  const createdAt = toIso(raw.createdAt) || toIso(raw.time) || new Date().toISOString();
  const date = new Date(createdAt);
  const rawChannel = raw.channel ?? raw.via;
  const channel = CHANNELS.includes(rawChannel) ? rawChannel : 'formsubmit';

  let emailStatus = 'pending';
  if (EMAIL_STATUSES.includes(raw.emailStatus)) {
    emailStatus = raw.emailStatus;
  } else if (raw.via || channel === 'email' || channel === 'mailto') {
    emailStatus = 'sent';
  }

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 96)
      : createRecordId(date);
  const time =
    typeof raw.time === 'string' && raw.time.trim()
      ? raw.time.trim().slice(0, 40)
      : date.toLocaleString('zh-CN', { hour12: false });

  return {
    id,
    target,
    role: info.name,
    mood: info.mood,
    content,
    createdAt: date.toISOString(),
    time,
    words: content.length,
    emailTo: RECORD_EMAIL,
    emailStatus,
    channel,
    updatedAt: toIso(raw.updatedAt) || date.toISOString(),
  };
}

export function buildRecordEntry({
  target,
  content,
  time = new Date(),
  channel = 'formsubmit',
  emailStatus = 'pending',
} = {}) {
  const date =
    time instanceof Date && Number.isFinite(time.getTime())
      ? time
      : new Date(toIso(time) || Date.now());
  return sanitizeRecordEntry({
    id: createRecordId(date),
    target,
    content,
    createdAt: date.toISOString(),
    time: date.toLocaleString('zh-CN', { hour12: false }),
    channel,
    emailStatus,
  });
}

function normalizeRecords(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((item) => sanitizeRecordEntry(item))
    .filter(Boolean)
    .sort((a, b) => {
      const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
      return diff !== 0 ? diff : String(b.id).localeCompare(String(a.id));
    });
}

function readFallbackRows() {
  const storage = getStorage();
  if (storage) {
    try {
      const raw = storage.getItem(RECORD_FALLBACK_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // 备用存储损坏时退回内存
    }
  }
  return Array.from(memoryRecords.values());
}

function writeFallbackRows(rows) {
  const sorted = normalizeRecords(rows);
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(RECORD_FALLBACK_KEY, JSON.stringify(sorted));
      return;
    } catch {
      // 配额不足时退回内存
    }
  }
  memoryRecords.clear();
  sorted.forEach((item) => memoryRecords.set(item.id, item));
}

// 旧版本把最近记录放在 localStorage 的 peachy.v1.records 里；首次打开数据库时自动迁移
function readLegacyRecords() {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.records);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return [];
    return parsed
      .map((item) =>
        sanitizeRecordEntry({
          id: item?.id,
          target: item?.target,
          content: item?.content,
          time: item?.time,
          createdAt: item?.createdAt,
          channel: item?.via,
          emailStatus: 'sent',
          updatedAt: item?.updatedAt,
        }),
      )
      .filter(Boolean);
  } catch {
    return [];
  }
}

function removeLegacyRecords() {
  try {
    getStorage()?.removeItem(STORAGE_KEYS.records);
  } catch {
    // 忽略受限环境下的移除失败
  }
}

function openDb() {
  if (typeof indexedDB === 'undefined' || !indexedDB) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      let request;
      try {
        request = indexedDB.open(RECORD_DB_NAME, RECORD_DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(RECORD_STORE_NAME)) {
          const store = db.createObjectStore(RECORD_STORE_NAME, { keyPath: 'id' });
          store.createIndex('byCreatedAt', 'createdAt', { unique: false });
          store.createIndex('byTarget', 'target', { unique: false });
          store.createIndex('byEmailStatus', 'emailStatus', { unique: false });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error('无法打开记录数据库'));
      request.onblocked = () => reject(new Error('记录数据库被其他页面占用'));
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

async function runDb(mode, operation) {
  const db = await openDb();
  if (!db) return { available: false, result: undefined };
  const result = await new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(RECORD_STORE_NAME, mode);
    } catch (error) {
      reject(error);
      return;
    }
    let request;
    let requestResult;
    try {
      request = operation(tx.objectStore(RECORD_STORE_NAME));
    } catch (error) {
      reject(error);
      return;
    }
    if (request && typeof request === 'object' && 'onsuccess' in request) {
      request.onsuccess = () => {
        requestResult = request.result;
      };
      request.onerror = () => reject(request.error || new Error('记录数据库请求失败'));
    }
    tx.oncomplete = () => resolve(requestResult);
    tx.onerror = () => reject(tx.error || request?.error || new Error('记录数据库操作失败'));
    tx.onabort = () => reject(tx.error || new Error('记录数据库操作中止'));
  });
  return { available: true, result };
}

export async function listRecords() {
  try {
    const { available, result } = await runDb('readonly', (store) => store.getAll());
    if (available) {
      let rows = Array.isArray(result) ? result : [];
      const legacy = readLegacyRecords();
      if (legacy.length) {
        const existingIds = new Set(rows.map((item) => item?.id));
        const missing = legacy.filter((item) => !existingIds.has(item.id));
        if (missing.length) {
          await runDb('readwrite', (store) => {
            missing.forEach((item) => store.put(item));
            return null;
          });
          rows = rows.concat(missing);
        }
        removeLegacyRecords();
      }
      return normalizeRecords(rows);
    }
  } catch {
    // IndexedDB 不可用时退回本地备用存储
  }

  let rows = readFallbackRows();
  const legacy = readLegacyRecords();
  if (legacy.length) {
    const existingIds = new Set(rows.map((item) => item?.id));
    rows = rows.concat(legacy.filter((item) => !existingIds.has(item.id)));
    writeFallbackRows(rows);
    removeLegacyRecords();
  }
  return normalizeRecords(rows);
}

export async function saveRecord(input) {
  const record = sanitizeRecordEntry(input);
  if (!record) throw new Error('记录内容不能为空');
  try {
    const { available } = await runDb('readwrite', (store) => store.put(record));
    if (available) return record;
  } catch {
    // IndexedDB 写入失败时退回本地备用存储
  }
  const rows = readFallbackRows().filter((item) => item?.id !== record.id);
  rows.push(record);
  writeFallbackRows(rows);
  return record;
}

export async function updateRecord(id, patch = {}) {
  if (typeof id !== 'string' || !id) return null;
  const updatedAt = new Date().toISOString();
  try {
    const { available, result } = await runDb('readonly', (store) => store.get(id));
    if (available) {
      if (!result) return null;
      const next = sanitizeRecordEntry({ ...result, ...patch, id, updatedAt });
      if (!next) return null;
      await runDb('readwrite', (store) => store.put(next));
      return next;
    }
  } catch {
    // 退回本地备用存储
  }
  const rows = readFallbackRows();
  const index = rows.findIndex((item) => item?.id === id);
  if (index < 0) return null;
  const next = sanitizeRecordEntry({ ...rows[index], ...patch, id, updatedAt });
  if (!next) return null;
  rows[index] = next;
  writeFallbackRows(rows);
  return next;
}

export async function deleteRecord(id) {
  if (typeof id !== 'string' || !id) return false;
  try {
    const { available } = await runDb('readwrite', (store) => store.delete(id));
    if (available) return true;
  } catch {
    // 退回本地备用存储
  }
  const rows = readFallbackRows();
  const next = rows.filter((item) => item?.id !== id);
  writeFallbackRows(next);
  return next.length !== rows.length;
}

export async function clearRecords() {
  try {
    const { available } = await runDb('readwrite', (store) => store.clear());
    if (available) {
      memoryRecords.clear();
      return true;
    }
  } catch {
    // 退回本地备用存储
  }
  memoryRecords.clear();
  writeFallbackRows([]);
  return true;
}

export async function countRecords() {
  return (await listRecords()).length;
}

export function buildRecordsExport(records, now = new Date()) {
  const list = normalizeRecords(records);
  return {
    app: '桃气 TV · 心情信箱',
    database: RECORD_DB_NAME,
    table: RECORD_STORE_NAME,
    exportedAt: now.toISOString(),
    total: list.length,
    records: list,
  };
}

export function exportRecordsAsJson(records, now = new Date()) {
  return JSON.stringify(buildRecordsExport(records, now), null, 2);
}

export function exportRecordsAsText(records) {
  const list = normalizeRecords(records);
  if (!list.length) return '桃气 TV · 心情信箱\n（数据库里还没有记录）\n';
  const blocks = list.map((item, index) =>
    [
      `#${list.length - index} ${item.role} · ${item.mood}`,
      `时间：${item.time}`,
      `邮件状态：${getEmailStatusLabel(item.emailStatus)}`,
      `内容：${item.content}`,
    ].join('\n'),
  );
  return `桃气 TV · 心情信箱（数据库 ${RECORD_DB_NAME} / ${RECORD_STORE_NAME}）\n\n${blocks.join('\n\n')}\n`;
}

export function buildExportFilename(now = new Date(), format = 'json') {
  const pad = (value) => String(value).padStart(2, '0');
  const date = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours(),
  )}${pad(date.getMinutes())}`;
  return `peachy-records-${stamp}.${format === 'txt' ? 'txt' : 'json'}`;
}

export function downloadRecordsFile(records, format = 'json', now = new Date()) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return false;
  const isText = format === 'txt';
  const content = isText ? exportRecordsAsText(records) : exportRecordsAsJson(records, now);
  const blob = new Blob([content], {
    type: isText ? 'text/plain;charset=utf-8' : 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = buildExportFilename(now, isText ? 'txt' : 'json');
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
