import { useMemo, useState } from 'react';
import { ArrowLeft, Database, Film, LoaderCircle, SearchX, X } from 'lucide-react';
import ShowCard from './ShowCard';
import { GENRE_CATEGORIES } from '../data/catalog';
import { filterMovies } from '../data/movies';

const PAGE_SIZE = 12;

function GenreChip({ label, count, active, onClick }) {
  return (
    <button
      type="button"
      className={`chip ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {label}
      {typeof count === 'number' ? <span className="chip__count">{count}</span> : null}
    </button>
  );
}

export default function MoviePage({
  movies = [],
  status = 'loading',
  error = '',
  updatedAt = '',
  sourceCount = 0,
  onOpenShow,
  onGoUser,
  onRetry,
  onBackToEntry,
}) {
  const [genre, setGenre] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const genreCounts = useMemo(() => {
    const counts = new Map();
    GENRE_CATEGORIES.forEach((label) => {
      const count = movies.filter((movie) => movie.tags?.includes(label)).length;
      if (count > 0) counts.set(label, count);
    });
    return counts;
  }, [movies]);

  const filtered = useMemo(() => filterMovies(movies, { genre }), [movies, genre]);
  const visibleMovies = filtered.slice(0, visibleCount);
  const hasGenre = Boolean(genre);
  const updatedText = useMemo(() => {
    if (!updatedAt) return '';
    const date = new Date(updatedAt);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(
      date.getDate(),
    ).padStart(2, '0')} 更新`;
  }, [updatedAt]);

  const pickGenre = (label) => {
    setGenre((prev) => (prev === label ? '' : label));
    setVisibleCount(PAGE_SIZE);
  };

  const clearGenre = () => {
    setGenre('');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="page movie-page">
      <header className="page-head">
        <div className="page-head__top">
          {onBackToEntry ? (
            <button
              type="button"
              className="video-back"
              onClick={onBackToEntry}
              aria-label="返回主页"
              title="返回主页"
            >
              <ArrowLeft size={16} strokeWidth={2.3} aria-hidden="true" />
              <span>返回</span>
            </button>
          ) : null}
          <span className="page-kicker">CINEMA · 电影片库</span>
        </div>
        <h1>电影</h1>
        <p>动作、喜剧、科幻与悬疑，今晚换一部大银幕故事。</p>
        <div className="page-head__stats">
          <span>
            <strong>{movies.length}</strong> 部电影
          </span>
          <i />
          <span>
            <strong>{genreCounts.size}</strong> 个题材
          </span>
          <i />
          <span>{updatedText || '持续更新'}</span>
        </div>
      </header>

      {status === 'loading' ? (
        <div className="movie-state" role="status" aria-live="polite">
          <LoaderCircle size={18} className="spin" aria-hidden="true" />
          <span>正在加载电影片库…</span>
        </div>
      ) : null}

      {status === 'error' ? (
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <Film size={28} strokeWidth={1.8} />
          </span>
          <h3>电影片库暂时不可用</h3>
          <p>{error || '请检查网络后重试，或稍后再次打开电影页。'}</p>
          <div className="empty-state__actions">
            {onRetry ? (
              <button type="button" className="btn btn--soft btn--sm" onClick={onRetry}>
                重新加载
              </button>
            ) : null}
            {onGoUser ? (
              <button type="button" className="btn btn--ghost btn--sm" onClick={onGoUser}>
                <Database size={14} />
                添加数据源
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {status === 'ready' && movies.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <Film size={28} strokeWidth={1.8} />
          </span>
          <h3>电影片库正在更新中</h3>
          <p>每周会自动从公开接口补充最新的电影资源，稍后再来看看吧。</p>
          {onRetry ? (
            <div className="empty-state__actions">
              <button type="button" className="btn btn--soft btn--sm" onClick={onRetry}>
                重新加载
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {status === 'ready' && movies.length > 0 ? (
        <>
          <section className="filter-card movie-filter" aria-label="电影题材筛选">
            <div className="filter-row">
              <div className="filter-row__head">
                <span className="filter-label">
                  <span className="filter-label__dot filter-label__dot--blue" />
                  题材
                </span>
                {genre ? (
                  <button type="button" className="filter-clear" onClick={() => pickGenre(genre)}>
                    取消
                  </button>
                ) : null}
              </div>
              <div className="chip-scroll" role="group" aria-label="按电影题材筛选">
                <GenreChip label="全部" active={!genre} onClick={clearGenre} />
                {GENRE_CATEGORIES.filter((label) => genreCounts.has(label)).map((label) => (
                  <GenreChip
                    key={label}
                    label={label}
                    count={genreCounts.get(label)}
                    active={genre === label}
                    onClick={() => pickGenre(label)}
                  />
                ))}
              </div>
            </div>
          </section>

          <div className="result-bar">
            <div className="result-bar__text">
              <strong>{filtered.length}</strong>
              <span>{hasGenre ? ` 部 · ${genre}` : ' 部好电影，慢慢看'}</span>
            </div>
            {hasGenre ? (
              <button type="button" className="pill-action" onClick={clearGenre}>
                <X size={12} strokeWidth={2.6} />
                清除筛选
              </button>
            ) : null}
          </div>

          {filtered.length > 0 ? (
            <>
              <div className="show-grid">
                {visibleMovies.map((movie) => (
                  <ShowCard key={movie.id} show={movie} variant="grid" onOpen={onOpenShow} />
                ))}
              </div>
              {filtered.length > visibleCount ? (
                <div className="load-more-wrap">
                  <button
                    type="button"
                    className="btn btn--soft btn--md"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  >
                    加载更多
                    <span className="btn__count">还有 {filtered.length - visibleCount} 部</span>
                  </button>
                </div>
              ) : (
                <p className="list-end-note">已经到底啦，电影片库每周自动更新</p>
              )}
            </>
          ) : (
            <div className="empty-state">
              <span className="empty-state__icon" aria-hidden="true">
                <SearchX size={28} strokeWidth={1.8} />
              </span>
              <h3>这个题材暂时没有电影</h3>
              <p>换一个题材试试吧。</p>
              <div className="empty-state__actions">
                <button type="button" className="btn btn--soft btn--sm" onClick={clearGenre}>
                  清除筛选
                </button>
              </div>
            </div>
          )}
          {sourceCount > 0 ? (
            <p className="list-end-note movie-source-note">电影片库聚合自 {sourceCount} 个公开接口</p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
