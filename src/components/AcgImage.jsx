import { useRef, useState } from 'react';
import { useAcgImage } from '../hooks/useAcgImage';

/**
 * 二次元照片形象：接口可取到图片时展示照片，加载失败或接口不可用时展示本地兜底插画；
 * 照片地址失效时会自动向接口重新获取一次
 */
export default function AcgImage({ className = '', alt = '', fallback = null }) {
  const { url, refresh } = useAcgImage();
  const [failedUrl, setFailedUrl] = useState('');
  const retriedRef = useRef(false);

  if (!url || failedUrl === url) return fallback;

  const handleError = async () => {
    setFailedUrl(url);
    if (retriedRef.current) return;
    retriedRef.current = true;
    const next = await refresh();
    if (next && next !== url) setFailedUrl('');
  };

  return (
    <img
      className={className}
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleError}
    />
  );
}
