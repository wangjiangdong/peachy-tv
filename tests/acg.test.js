import { describe, expect, it, vi } from 'vitest';
import {
  ACG_CACHE_KEY,
  ACG_CACHE_TTL,
  ACG_IMAGE_ENDPOINT,
  buildAcgUrl,
  extractAcgExpiresAt,
  extractAcgImageUrl,
  getAcgImage,
  readAcgCache,
  writeAcgCache,
} from '../src/lib/acg';

function createStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

function jsonResponse(payload) {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

describe('ZWL：二次元照片形象接口（acg/adaptive）', () => {
  it('拼接接口地址并携带密钥与时间戳', () => {
    const url = new URL(buildAcgUrl({ key: 'test-key', nonce: 12345 }));
    expect(url.origin + url.pathname).toBe(ACG_IMAGE_ENDPOINT);
    expect(url.searchParams.get('key')).toBe('test-key');
    expect(url.searchParams.get('t')).toBe('12345');
    expect(new URL(buildAcgUrl()).searchParams.get('key')).toBeTruthy();
  });

  it('从多种返回结构中提取图片链接，并忽略报错载荷', () => {
    expect(extractAcgImageUrl({ code: 200, data: { url: 'https://img.test/a.jpg' } })).toBe(
      'https://img.test/a.jpg',
    );
    expect(extractAcgImageUrl({ data: ['https://img.test/b.png'] })).toBe('https://img.test/b.png');
    expect(extractAcgImageUrl({ data: { imgurl: 'https://img.test/c.webp' } })).toBe(
      'https://img.test/c.webp',
    );
    expect(extractAcgImageUrl('https://img.test/d.jpg')).toBe('https://img.test/d.jpg');
    expect(extractAcgImageUrl('{"data":"https://img.test/e.jpg"}')).toBe('https://img.test/e.jpg');
    expect(extractAcgImageUrl('图片地址：https://img.test/f.jpg 有效期3分钟')).toBe(
      'https://img.test/f.jpg',
    );
    expect(extractAcgImageUrl({ code: 500, msg: 'JSON解析失败', data: [] })).toBe('');
    expect(extractAcgImageUrl('暂无图片')).toBe('');
    expect(extractAcgImageUrl(null)).toBe('');
  });

  it('缓存图片链接并在 7 天内直接复用，过期后重新请求接口', async () => {
    const storage = createStorage();
    const baseTime = 1_800_000_000_000;
    const fetchMock = vi.fn().mockImplementation(async () =>
      jsonResponse({ code: 200, data: { url: `https://img.test/${fetchMock.mock.calls.length}.jpg` } }),
    );

    const first = await getAcgImage({ fetchImpl: fetchMock, storage, now: baseTime });
    expect(first).toBe('https://img.test/1.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestUrl = new URL(fetchMock.mock.calls[0][0]);
    expect(requestUrl.searchParams.get('key')).toBeTruthy();
    expect(requestUrl.searchParams.get('t')).toBe(String(baseTime));
    expect(readAcgCache({ storage, now: baseTime })?.fresh).toBe(true);
    expect(JSON.parse(storage.getItem(ACG_CACHE_KEY))).toMatchObject({ url: first, fetchedAt: baseTime });

    // 一周内直接用缓存，不再请求接口
    const cached = await getAcgImage({
      fetchImpl: fetchMock,
      storage,
      now: baseTime + ACG_CACHE_TTL - 1000,
    });
    expect(cached).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 满一周后缓存过期，自动向接口换取新链接
    const refreshed = await getAcgImage({
      fetchImpl: fetchMock,
      storage,
      now: baseTime + ACG_CACHE_TTL + 1,
    });
    expect(refreshed).toBe('https://img.test/2.jpg');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // force 强制刷新
    const forced = await getAcgImage({ fetchImpl: fetchMock, storage, now: baseTime + ACG_CACHE_TTL + 2, force: true });
    expect(forced).toBe('https://img.test/3.jpg');
  });

  it('优先取 image_url 而不是 base_api_url，并按接口链接有效期到期自动刷新', async () => {
    const baseTime = Date.parse('2026-12-29T11:15:00.000Z');
    const payload = {
      code: 200,
      msg: '请求成功',
      data: {
        base_api_url: 'https://acg.yaohud.cn/dm/adaptive.php',
        device: 'pc',
        image_url: 'https://acg.yaohud.cn/dm/adaptive.php?encrypt=a3f5c6228cf812b787b4db1784eba5ac&t=1798542898',
        expire_seconds: 180,
      },
    };
    expect(extractAcgImageUrl(payload)).toBe(payload.data.image_url);
    expect(extractAcgExpiresAt(payload, baseTime)).toBe(baseTime + 180 * 1000);
    expect(extractAcgExpiresAt({ code: 500, data: [] }, baseTime)).toBe(0);
    expect(extractAcgExpiresAt({ data: { expire_time: '2026-12-29 19:17:58' } }, baseTime)).toBe(
      Date.parse('2026-12-29T19:17:58+08:00'),
    );

    const storage = createStorage();
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(payload));
    const first = await getAcgImage({ fetchImpl: fetchMock, storage, now: baseTime });
    expect(first).toBe(payload.data.image_url);
    expect(readAcgCache({ storage, now: baseTime })).toMatchObject({
      url: payload.data.image_url,
      fresh: true,
      expiresAt: baseTime + 180 * 1000,
    });

    // 有效期内复用缓存
    const warm = await getAcgImage({ fetchImpl: fetchMock, storage, now: baseTime + 100 * 1000 });
    expect(warm).toBe(payload.data.image_url);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 链接临近到期（提前 10 秒视为过期）后自动重新请求接口
    const renewed = await getAcgImage({ fetchImpl: fetchMock, storage, now: baseTime + 171 * 1000 });
    expect(renewed).toBe(payload.data.image_url);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(readAcgCache({ storage, now: baseTime + 171 * 1000 })?.expiresAt).toBe(
      baseTime + 351 * 1000,
    );
  });

  it('接口直接返回图片流时使用请求地址，接口失败时回退旧缓存或抛错', async () => {
    const storage = createStorage();
    const now = 1_800_000_100_000;
    const imageUrl = buildAcgUrl({ nonce: now });
    const imageFetch = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'image/jpeg' } }),
    );
    const streamUrl = await getAcgImage({ fetchImpl: imageFetch, storage, now });
    expect(streamUrl).toBe(imageUrl);
    expect(writeAcgCache('https://img.test/old.jpg', { storage, now: now - ACG_CACHE_TTL - 5 })).toBe(true);

    const failFetch = vi.fn().mockResolvedValue(jsonResponse({ code: 500, msg: 'JSON解析失败', data: [] }));
    // 接口返回报错载荷时回退旧缓存
    expect(await getAcgImage({ fetchImpl: failFetch, storage, now })).toBe('https://img.test/old.jpg');

    const emptyStorage = createStorage();
    await expect(getAcgImage({ fetchImpl: failFetch, storage: emptyStorage, now })).rejects.toThrow(
      '暂时没有返回图片',
    );
    const networkFail = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(
      getAcgImage({ fetchImpl: networkFail, storage: emptyStorage, now }),
    ).rejects.toThrow('形象接口网络连接失败');
  });
});
