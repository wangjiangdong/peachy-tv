import { Star } from 'lucide-react';
import Poster from './Poster';
import { getEpisodeCount } from '../data/catalog';

export default function ShowCard({ show, variant = 'rail', rank, badge, onOpen }) {
  const count = getEpisodeCount(show);
  const mood = show.moods?.[0] ?? show.regionLabel;
  return (
    <button
      type="button"
      className={`show-card show-card--${variant}`}
      onClick={() => onOpen?.(show)}
      aria-label={`查看《${show.title}》详情，${show.regionLabel}，全${count}集`}
    >
      <div className="show-card__poster">
        <Poster show={show} />
        {rank ? (
          <span className={`rank-badge ${rank <= 3 ? 'rank-badge--hot' : ''}`} aria-hidden="true">
            {String(rank).padStart(2, '0')}
          </span>
        ) : null}
        {badge ? <span className="show-card__flag">{badge}</span> : null}
        {show.rating > 0 ? (
          <span className="rating-badge" aria-label={`评分 ${show.rating}`}>
            <Star size={10} fill="currentColor" strokeWidth={0} />
            {Number(show.rating).toFixed(1)}
          </span>
        ) : null}
      </div>
      <div className="show-card__info">
        <span className="show-card__title">{show.title}</span>
        <span className="show-card__meta">
          {variant === 'rail'
            ? `${mood} · 全${count}集`
            : `${show.regionLabel} · 全${count}集 · ${mood}`}
        </span>
      </div>
    </button>
  );
}
