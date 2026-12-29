import { useCallback, useEffect, useRef, useState } from 'react';
import { getAcgImage, readAcgCache } from '../lib/acg';

/**
 * 读取二次元照片形象链接：先展示本地缓存，再按一周有效期自动向接口刷新；
 * 图片地址失效（如签名链接过期）时可调用 refresh 强制换一张
 */
export function useAcgImage() {
  const [url, setUrl] = useState(() => {
    const cached = readAcgCache({ freshOnly: false });
    return cached?.url || '';
  });
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    getAcgImage()
      .then((next) => {
        if (aliveRef.current && next) setUrl(next);
      })
      .catch(() => {
        // 接口不可用时保留缓存 / 本地 SVG 插画
      });
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await getAcgImage({ force: true });
      if (aliveRef.current && next) setUrl(next);
      return next || '';
    } catch {
      return '';
    }
  }, []);

  return { url, refresh };
}
