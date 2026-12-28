import { useEffect, useRef, useState } from 'react';
import { Play, Star } from 'lucide-react';
import { getBackdropLayers } from '../data/art';
import { getEpisodeCount, getResumeInfo } from '../data/catalog';

export default function HeroCarousel({ items, tab, progress, onOpen, onPlay }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef(null);
  const frameRef = useRef(0);

  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) trackRef.current.scrollLeft = 0;
  }, [tab.key]);

  const handleScroll = () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track) return;
      const card = track.querySelector('.hero-card');
      if (!card) return;
      const styles = window.getComputedStyle(track);
      const gap = parseFloat(styles.columnGap || styles.gap || '12') || 12;
      const step = card.getBoundingClientRect().width + gap;
      if (step <= 0) return;
      const next = Math.min(items.length - 1, Math.max(0, Math.round(track.scrollLeft / step)));
      setActiveIndex(next);
    });
  };

  useEffect(() => {
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const goTo = (index) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector('.hero-card');
    if (!card) return;
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap || '12') || 12;
    const step = card.getBoundingClientRect().width + gap;
    track.scrollTo({ left: index * step, behavior: 'smooth' });
    setActiveIndex(index);
  };

  if (!items.length) return null;

  return (
    <section className="hero" aria-label={`${tab.label}精选推荐`}>
      <div className="hero-rail" ref={trackRef} onScroll={handleScroll}>
        {items.map((show) => {
          const resume = getResumeInfo(show, progress);
          const cta = resume.hasProgress && !resume.finished ? '继续观看' : '立即播放';
          return (
            <article
              key={show.id}
              className="hero-card"
              style={{ backgroundImage: getBackdropLayers(show) }}
              onClick={() => onOpen(show)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpen(show);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`${show.title}，${tab.kicker}，点击查看详情`}
            >
              <div className="hero-card__top">
                <span className="hero-pill">{tab.kicker}</span>
                <span className="hero-pill hero-pill--ghost">本周心动热播</span>
              </div>
              <div className="hero-card__content">
                <div className="hero-card__eyebrow">
                  {Number(show.rating) > 0 ? (
                    <>
                      <Star size={12} fill="currentColor" strokeWidth={0} />
                      <span>{Number(show.rating).toFixed(1)}</span>
                      <span className="hero-card__dot" />
                    </>
                  ) : null}
                  <span>{show.moods.slice(0, 3).join(' / ')}</span>
                </div>
                <h2 className="hero-card__title">{show.title}</h2>
                <p className="hero-card__subtitle">{show.subtitle}</p>
                <p className="hero-card__synopsis">{show.synopsis}</p>
                <div className="hero-card__actions">
                  <button
                    type="button"
                    className="btn btn--hero"
                    onClick={(event) => {
                      event.stopPropagation();
                      onPlay(show);
                    }}
                  >
                    <Play size={15} fill="currentColor" strokeWidth={0} />
                    {cta}
                  </button>
                  <span className="hero-card__meta">
                    {show.regionLabel} · 全{getEpisodeCount(show)}集
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {items.length > 1 ? (
        <div className="hero-dots" role="tablist" aria-label="切换精选推荐">
          {items.map((show, index) => (
            <button
              key={show.id}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              aria-label={`查看第 ${index + 1} 部精选：《${show.title}》`}
              className={`hero-dot ${index === activeIndex ? 'is-active' : ''}`}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
