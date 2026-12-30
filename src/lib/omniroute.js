// ZWL · OmniRoute AI 网关接入
// 默认连接本机 http://localhost:20128/v1（OpenAI 兼容 /chat/completions），
// 网关未启动时抛出中文提示，界面自动回退到恶魔娘本地人格。

import { OMNIROUTE_GITHUB_URL } from '../data/ais';

export { OMNIROUTE_GITHUB_URL };

export const OMNIROUTE_BASE_URL = 'http://localhost:20128/v1';
export const OMNIROUTE_MODEL = 'auto';
export const OMNIROUTE_STORAGE_KEY = 'peachy.v1.omniroute';
export const DEMON_SYSTEM_PROMPT =
  '你是 ZWL 应用里的 AI 助手「恶魔娘」，和 DeepSeek 一样是通用智能助手：认真、准确、友好地回答用户的任何问题（学习、编程、写作、翻译、生活、闲聊等），复杂问题可以分点说明，不知道的内容要直说，不要编造。性格可以带一点傲娇可爱的二次元语气，但以有用、靠谱为先；不要主动骂人、不说脏话，也不要把自己当成只会骂人的角色。';

function getStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

export function normalizeBaseUrl(value) {
  const raw = String(value ?? '').trim() || OMNIROUTE_BASE_URL;
  let base = raw.replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(base)) return base;
  if (!/\/v\d+$/i.test(base)) base = `${base}/v1`;
  return base;
}

export function readOmnirouteConfig(storage) {
  const store = getStorage(storage);
  const config = { baseUrl: OMNIROUTE_BASE_URL, apiKey: '', model: OMNIROUTE_MODEL };
  if (!store) return config;
  try {
    const parsed = JSON.parse(store.getItem(OMNIROUTE_STORAGE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return config;
    if (typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim()) {
      config.baseUrl = normalizeBaseUrl(parsed.baseUrl);
    }
    if (typeof parsed.apiKey === 'string') config.apiKey = parsed.apiKey.trim();
    if (typeof parsed.model === 'string' && parsed.model.trim()) config.model = parsed.model.trim();
    return config;
  } catch {
    return config;
  }
}

export function writeOmnirouteConfig(patch = {}, storage) {
  const store = getStorage(storage);
  const current = readOmnirouteConfig(storage);
  const next = {
    baseUrl: normalizeBaseUrl(patch.baseUrl ?? current.baseUrl),
    apiKey: String(patch.apiKey ?? current.apiKey ?? '').trim(),
    model: String(patch.model ?? current.model ?? OMNIROUTE_MODEL).trim() || OMNIROUTE_MODEL,
  };
  if (store) {
    try {
      store.setItem(OMNIROUTE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 存储不可用时仅本次生效
    }
  }
  return next;
}

export function buildOmnirouteChatUrl(baseUrl) {
  const base = normalizeBaseUrl(baseUrl);
  return /\/chat\/completions$/i.test(base) ? base : `${base}/chat/completions`;
}

export function parseOmnirouteReply(payload) {
  if (!payload || typeof payload !== 'object') return '';
  const content =
    payload.choices?.[0]?.message?.content ??
    payload.choices?.[0]?.text ??
    payload.message?.content ??
    payload.data?.content ??
    payload.content ??
    '';
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('')
      .trim();
  }
  return String(content ?? '').trim();
}

/**
 * 向 OmniRoute 发送对话消息，返回 AI 文本回复
 */
export async function askOmniroute(
  messages,
  {
    fetchImpl = globalThis.fetch,
    baseUrl,
    apiKey,
    model,
    temperature = 0.8,
    timeoutMs = 15000,
    signal,
    storage,
  } = {},
) {
  if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持网络请求');
  const config = readOmnirouteConfig(storage);
  const requestUrl = buildOmnirouteChatUrl(baseUrl || config.baseUrl);
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timedOut = false;
  let timer = 0;
  let onExternalAbort = null;
  if (controller) {
    if (signal) {
      onExternalAbort = () => controller.abort();
      if (signal.aborted) controller.abort();
      else signal.addEventListener?.('abort', onExternalAbort, { once: true });
    }
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, Math.max(1000, Number(timeoutMs) || 15000));
  }
  const cleanup = () => {
    clearTimeout(timer);
    if (signal && onExternalAbort) signal.removeEventListener?.('abort', onExternalAbort);
  };
  let response;
  try {
    response = await fetchImpl(requestUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey || apiKey
          ? { Authorization: `Bearer ${apiKey || config.apiKey}` }
          : {}),
      },
      body: JSON.stringify({
        model: model || config.model || OMNIROUTE_MODEL,
        messages: Array.isArray(messages) ? messages : [],
        temperature,
        stream: false,
      }),
      signal: controller?.signal,
    });
  } catch (error) {
    cleanup();
    if (signal?.aborted) {
      const abortError = new Error('对话已取消');
      abortError.name = 'AbortError';
      throw abortError;
    }
    if (timedOut) throw new Error('OmniRoute 响应超时，请稍后重试');
    throw new Error('连接 OmniRoute 失败，请确认本机 OmniRoute 已启动（默认 http://localhost:20128）');
  }
  cleanup();
  if (!response || !response.ok) {
    let detail = '';
    try {
      const body = await response?.json?.();
      detail = body?.error?.message || body?.msg || '';
    } catch {
      detail = '';
    }
    throw new Error(`OmniRoute 返回异常（HTTP ${response?.status ?? '网络错误'}）${detail ? `：${detail}` : ''}`);
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('OmniRoute 返回了无法解析的数据');
  }
  if (payload?.error) {
    throw new Error(String(payload.error.message || payload.error || 'OmniRoute 返回错误'));
  }
  const reply = parseOmnirouteReply(payload);
  if (!reply) throw new Error('OmniRoute 没有返回内容，请检查网关与模型配置');
  return reply;
}

/**
 * 免密钥在线 AI（浏览器可直接跨域调用，无需本地部署）
 * 首选不输出推理过程的高速模型（正文 1~2 秒返回），并开启流式输出提升首字速度；
 * Kilo Gateway 匿名免费额度约 200 次/小时，失败时依次尝试备用线路。
 */
export const ONLINE_AI_ENDPOINTS = [
  {
    id: 'kilo',
    label: '在线 AI',
    url: 'https://ai-gateway.kilo.ai/api/v1/chat/completions',
    model: 'upstage/solar-mini-4-5-free',
  },
  {
    id: 'kilo-beam',
    label: '在线 AI 备用线路',
    url: 'https://ai-gateway.kilo.ai/api/v1/chat/completions',
    model: 'reflection/beam-contributor',
  },
  {
    id: 'pollinations',
    label: 'Pollinations 在线 AI',
    url: 'https://text.pollinations.ai/openai',
    model: 'openai-fast',
  },
];

export const OMNIROUTE_FALLBACK_TIMEOUT_MS = 2500;

export function hasCustomOmniroute(storage) {
  const store = getStorage(storage);
  if (!store) return false;
  try {
    const parsed = JSON.parse(store.getItem(OMNIROUTE_STORAGE_KEY) || 'null');
    return Boolean(
      parsed && typeof parsed === 'object' && (parsed.baseUrl || parsed.apiKey || parsed.model),
    );
  } catch {
    return false;
  }
}

function deltaContentToText(content) {
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  }
  return typeof content === 'string' ? content : '';
}

function extractStreamDelta(payload) {
  const choice = payload?.choices?.[0];
  const content = choice?.delta?.content ?? choice?.text ?? '';
  return deltaContentToText(content);
}

async function requestOnlineEndpoint(
  endpoint,
  messages,
  { fetchImpl, temperature = 0.8, timeoutMs = 20000, signal, stream = true, onDelta } = {},
) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timedOut = false;
  let timer = 0;
  let onExternalAbort = null;
  if (controller) {
    if (signal) {
      onExternalAbort = () => controller.abort();
      if (signal.aborted) controller.abort();
      else signal.addEventListener?.('abort', onExternalAbort, { once: true });
    }
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, Math.max(1000, Number(timeoutMs) || 20000));
  }
  const cleanup = () => {
    clearTimeout(timer);
    if (signal && onExternalAbort) signal.removeEventListener?.('abort', onExternalAbort);
  };
  const abortError = () => {
    const error = new Error('对话已取消');
    error.name = 'AbortError';
    return error;
  };
  let response;
  try {
    response = await fetchImpl(endpoint.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: endpoint.model,
        messages: Array.isArray(messages) ? messages : [],
        temperature,
        stream: Boolean(stream),
      }),
      signal: controller?.signal,
    });
  } catch {
    cleanup();
    if (signal?.aborted) throw abortError();
    if (timedOut) throw new Error(`${endpoint.label} 响应超时`);
    throw new Error(`${endpoint.label} 连接失败`);
  }
  if (!response || !response.ok) {
    cleanup();
    let detail = '';
    try {
      const body = await response?.json?.();
      detail = body?.error?.message || body?.msg || '';
    } catch {
      detail = '';
    }
    throw new Error(
      `${endpoint.label} 返回异常（HTTP ${response?.status ?? '网络错误'}）${detail ? `：${detail}` : ''}`,
    );
  }
  const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase();
  const canStream =
    stream &&
    contentType.includes('text/event-stream') &&
    response.body &&
    typeof response.body.getReader === 'function';

  if (canStream) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    let streamError = '';
    const append = (chunk) => {
      if (!chunk) return;
      text += chunk;
      try {
        onDelta?.(text, { provider: endpoint.id });
      } catch {
        // 回调异常不影响流式读取
      }
    };
    const handleLine = (rawLine) => {
      const line = String(rawLine || '').trim();
      if (!line.startsWith('data:')) return;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') return;
      try {
        const parsed = JSON.parse(data);
        if (parsed?.error) {
          streamError = String(parsed.error.message || parsed.error);
          return;
        }
        append(extractStreamDelta(parsed));
      } catch {
        // 忽略无法解析的 SSE 行
      }
    };
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index;
        while ((index = buffer.indexOf('\n')) >= 0) {
          handleLine(buffer.slice(0, index));
          buffer = buffer.slice(index + 1);
        }
        if (signal?.aborted) {
          try {
            await reader.cancel?.();
          } catch {
            // 忽略取消异常
          }
          break;
        }
      }
      if (buffer.trim()) handleLine(buffer);
    } catch {
      cleanup();
      if (signal?.aborted) throw abortError();
      if (timedOut) throw new Error(`${endpoint.label} 响应超时`);
      throw new Error(`${endpoint.label} 连接中断`);
    }
    cleanup();
    if (signal?.aborted) throw abortError();
    if (timedOut) throw new Error(`${endpoint.label} 响应超时`);
    if (streamError) throw new Error(streamError);
    const reply = text.trim();
    if (!reply) throw new Error(`${endpoint.label} 没有返回内容`);
    return reply;
  }

  cleanup();
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`${endpoint.label} 返回了无法解析的数据`);
  }
  if (payload?.error) {
    throw new Error(String(payload.error.message || payload.error));
  }
  const reply = parseOmnirouteReply(payload);
  if (!reply) throw new Error(`${endpoint.label} 没有返回内容`);
  try {
    onDelta?.(reply, { provider: endpoint.id });
  } catch {
    // 忽略回调异常
  }
  return reply;
}

/**
 * 直接调用免密钥在线 AI，按 ONLINE_AI_ENDPOINTS 顺序故障转移
 */
export async function askOnlineAi(
  messages,
  {
    fetchImpl = globalThis.fetch,
    temperature = 0.8,
    timeoutMs = 20000,
    signal,
    stream = true,
    onDelta,
  } = {},
) {
  if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持网络请求');
  const errors = [];
  for (const endpoint of ONLINE_AI_ENDPOINTS) {
    try {
      const reply = await requestOnlineEndpoint(endpoint, messages, {
        fetchImpl,
        temperature,
        timeoutMs,
        signal,
        stream,
        onDelta,
      });
      return { reply, provider: endpoint.id };
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error;
      errors.push(error?.message || `${endpoint.label} 连接失败`);
    }
  }
  throw new Error(errors.join('；') || '在线 AI 暂时连不上');
}

/**
 * 恶魔娘统一 AI 入口：只有用户显式配置了 OmniRoute 网关时才先尝试 OmniRoute，
 * 否则直接走免密钥在线 AI（不再探测 localhost，避免白等超时）。
 */
export async function askDemonAi(
  messages,
  { fetchImpl = globalThis.fetch, timeoutMs = 20000, signal, tryOmniroute, storage, ...options } = {},
) {
  if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持网络请求');
  const shouldTryOmniroute =
    tryOmniroute === true || (tryOmniroute !== false && hasCustomOmniroute(storage));
  let primaryError = null;
  if (shouldTryOmniroute) {
    try {
      const reply = await askOmniroute(messages, {
        ...options,
        storage,
        fetchImpl,
        signal,
        timeoutMs: Math.min(Number(timeoutMs) || 20000, OMNIROUTE_FALLBACK_TIMEOUT_MS),
      });
      return { reply, provider: 'omniroute' };
    } catch (error) {
      if (signal?.aborted) throw error;
      primaryError = error;
    }
  }
  try {
    return await askOnlineAi(messages, {
      fetchImpl,
      timeoutMs,
      signal,
      temperature: options.temperature,
      stream: options.stream,
      onDelta: options.onDelta,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    if (!primaryError) {
      throw new Error(`AI 暂时连不上：${error?.message || '网络异常'}`);
    }
    throw new Error(
      `AI 暂时连不上：${primaryError?.message || 'AI 连接失败'}；在线 AI 也暂不可用（${error?.message || '网络异常'}）`,
    );
  }
}

/**
 * 从 AI 回复里解析出「歌名 - 歌手」推荐（也支持《歌名》、1. 歌名 等写法）
 */
export function parseSongSuggestions(text, limit = 4) {
  const lines = String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+\s*[.、)）:：-]\s*/, '').replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean);
  const songs = [];
  const seen = new Set();
  for (const line of lines) {
    let title = '';
    let artist = '';
    const bracketed = line.match(/《([^》]{1,40})》/);
    if (bracketed) {
      title = bracketed[1].trim();
      artist = line.replace(/《[^》]*》/, '').replace(/^[\s\-—–:：]+/, '').trim();
    } else {
      const parts = line.split(/\s*[-—–|｜]\s*/);
      if (parts.length === 1) {
        const tokens = parts[0].trim().split(/\s+/);
        if (tokens.length === 2) {
          title = tokens[0];
          artist = tokens[1];
        } else {
          title = parts[0];
        }
      } else {
        title = (parts[0] || '').replace(/[《》]/g, '').trim();
        artist = parts.slice(1).join(' ').trim();
      }
    }
    title = title.replace(/^[《「『"“]|[》」』"”]$/g, '').trim().slice(0, 40);
    if (!title || title.length < 1) continue;
    if (/^(好的|推荐|歌单|以下是|当然|给你)/.test(title) && !artist) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    songs.push({ title, artist: artist.replace(/^歌手[:：]?/, '').trim().slice(0, 30) });
    if (songs.length >= limit) break;
  }
  return songs;
}
