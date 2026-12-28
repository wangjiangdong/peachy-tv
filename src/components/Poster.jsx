import { useEffect, useState } from 'react';
import { getPoster } from '../data/art';

/**
 * 数据源海报优先加载远程图片，失败时自动回退到本地生成的插画封面。
 */
export default function Poster({ show, className = '', loading = 'lazy' }) {
  const [remoteFailed, setRemoteFailed] = useState(false);

  useEffect(() => {
    setRemoteFailed(false);
  }, [show?.id]);

  const fallback = getPoster(show);
  const src = show?.remotePoster && !remoteFailed ? show.remotePoster : fallback;

  if (!show || !src) return null;
  return (
    <img
      className={`poster ${className}`.trim()}
      src={src}
      alt={`${show.title}封面`}
      loading={loading}
      decoding="async"
      draggable={false}
      onError={() => {
        if (show.remotePoster && src === show.remotePoster) setRemoteFailed(true);
      }}
    />
  );
}
