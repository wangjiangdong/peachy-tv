import { useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, Heart, Info, Link2, Play, Star } from 'lucide-react';
import ShowCard from './ShowCard';
import { getBackdropLayers } from '../data/art';
import {
  REGION_CATEGORIES,
  getEpisodeCount,
  getEpisodeList,
  getResumeInfo,
} from '../data/catalog';
import { formatTime } from '../lib/progress';

export default function Detail({
  show,
  progress,
  isFavorite,
  allShows,
  onClose,
  onPlay,
  onToggleFavorite,
  onOpenShow,
}) {
  const overlayRef = useRef(null);
  const episodes = useMemo(() => getEpisodeList(show), [show]);
  const count = getEpisodeCount(show);
  const resume = getResumeInfo(show, progress);

  const primaryEpisode = resume.finished ? 0 : resume.episode;
  const primaryStart = resume.finished ? 0 : resume.startAt;
  const hasPartialProgress = resume.hasProgress && !resume.finished;
  const primaryLabel = resume.finished
    ? '重新观看'
    : hasPartialProgress
      ? `继续观看 · 第${primaryEpisode + 1}集`
      : '立即播放 · 第1集';
  const primarySub = hasPartialProgress
    ? primaryStart > 4
      ? `从 ${formatTime(primaryStart)} 继续`
      : `全 ${count} 集`
    : `全 ${count} 集`;

  const related = useMemo(() => {
    if (!Array.isArray(allShows)) return [];
    const genreSet = new Set(show.tags.filter((tag) => !REGION_CATEGORIES.includes(tag)));
    const scoreOf = (item) => {
      const sharedGenres = item.tags.filter((tag) => genreSet.has(tag)).length;
      const sameRegion = item.region === show.region ? 2 : 0;
      return sharedGenres * 2 + sameRegion + (item.rating || 0) / 10;
    };
    return allShows
      .filter((item) => item.id !== show.id)
      .sort((a, b) => scoreOf(b) - scoreOf(a))
      .slice(0, 8);
  }, [allShows, show]);

  useEffect(() => {
    if (overlayRef.current) overlayRef.current.scrollTop = 0;
  }, [show.id]);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="detail-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${show.title}详情`}
      ref={overlayRef}
    >
      <div className="detail-hero" style={{ backgroundImage: getBackdropLayers(show) }}>
        <div className="detail-hero__shade" />
        <div className="detail-topbar">
          <button
            type="button"
            className="icon-btn icon-btn--glass-dark"
            onClick={onClose}
            aria-label="返回"
          >
            <ChevronLeft size={21} strokeWidth={2.3} />
          </button>
          <button
            type="button"
            className={`icon-btn icon-btn--glass-dark ${isFavorite ? 'is-fav' : ''}`}
            onClick={() => onToggleFavorite(show)}
            aria-label={isFavorite ? `取消追剧《${show.title}》` : `追剧《${show.title}》`}
          >
            <Heart
              size={19}
              strokeWidth={2.1}
              fill={isFavorite ? 'currentColor' : 'none'}
            />
          </button>
        </div>
        <span className="detail-hero__kicker">
          {show.subtitle || show.regionLabel}
        </span>
      </div>

      <div className="detail-sheet">
        <div className="detail-intro">
          <div className="detail-title-row">
            <h1>{show.title}</h1>
            {show.rating > 0 ? (
              <span className="detail-rating">
                <Star size={13} fill="currentColor" strokeWidth={0} />
                {Number(show.rating).toFixed(1)}
              </span>
            ) : null}
          </div>
          <p className="detail-subtitle">{show.subtitle}</p>

          <div className="detail-pills">
            <span className="meta-pill meta-pill--accent">{show.regionLabel}</span>
            <span className="meta-pill">{show.year}</span>
            <span className="meta-pill">全 {count} 集</span>
            {show.moods?.slice(0, 3).map((mood) => (
              <span className="meta-pill meta-pill--ghost" key={mood}>
                {mood}
              </span>
            ))}
          </div>

          <p className="detail-synopsis">{show.synopsis}</p>

          <div className="detail-tags" aria-label="分类标签">
            {show.tags.slice(0, 6).map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        </div>

        <div className="detail-actions">
          <button
            type="button"
            className="btn btn--primary btn--lg detail-play"
            onClick={() => onPlay(primaryEpisode, { startAt: primaryStart })}
          >
            <span className="detail-play__icon" aria-hidden="true">
              <Play size={18} fill="currentColor" strokeWidth={0} />
            </span>
            <span className="detail-play__text">
              <strong>{primaryLabel}</strong>
              <em>{primarySub}</em>
            </span>
          </button>
          <button
            type="button"
            className={`favorite-btn ${isFavorite ? 'is-active' : ''}`}
            onClick={() => onToggleFavorite(show)}
            aria-pressed={isFavorite}
          >
            <Heart size={19} strokeWidth={2.1} fill={isFavorite ? 'currentColor' : 'none'} />
            <span>{isFavorite ? '已追剧' : '追剧'}</span>
          </button>
        </div>

        {hasPartialProgress && (primaryEpisode > 0 || primaryStart > 4) ? (
          <button
            type="button"
            className="detail-restart"
            onClick={() => onPlay(0, { startAt: 0 })}
          >
            从第 1 集重新开始
          </button>
        ) : null}

        <section className="detail-section">
          <div className="detail-section__head">
            <h2>选集</h2>
            <span>
              共 {count} 集{show.source === 'builtin' ? ' · 演示片源' : ''}
            </span>
          </div>
          <div className="rail-scroll episode-rail" role="group" aria-label="剧集列表">
            {episodes.map((episode) => {
              const current =
                hasPartialProgress && resume.episode === episode.index && episode.index >= 0;
              return (
                <button
                  key={episode.index}
                  type="button"
                  className={`episode-pill ${current ? 'is-current' : ''}`}
                  onClick={() =>
                    onPlay(episode.index, {
                      startAt: current ? resume.startAt : 0,
                    })
                  }
                  aria-label={`播放第 ${episode.index + 1} 集`}
                >
                  <span className="episode-pill__num">
                    {String(episode.index + 1).padStart(2, '0')}
                  </span>
                  <span className="episode-pill__label">
                    {current ? '看到这' : `第${episode.index + 1}集`}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="detail-ep-note">左右滑动选集，点击即可播放</p>
        </section>

        <div className="detail-source-note">
          {show.source === 'builtin' ? (
            <>
              <Info size={14} strokeWidth={2.1} />
              <span>演示片库使用公开示例短片模拟播放，选集内容不代表真实剧情。</span>
            </>
          ) : (
            <>
              <Link2 size={14} strokeWidth={2.1} />
              <span>片源来自「{show.sourceName || '我的片源'}」</span>
            </>
          )}
        </div>

        {related.length > 0 ? (
          <section className="detail-section detail-section--related">
            <div className="detail-section__head">
              <h2>你可能也喜欢</h2>
              <span>同类好剧推荐</span>
            </div>
            <div className="rail-scroll">
              {related.map((item) => (
                <ShowCard key={item.id} show={item} variant="rail" onOpen={onOpenShow} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
