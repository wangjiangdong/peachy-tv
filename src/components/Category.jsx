import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Database, SearchX, X } from 'lucide-react';
import ShowCard from './ShowCard';
import {
  ALL_CATEGORY_LABELS,
  GENRE_CATEGORIES,
  REGION_CATEGORIES,
  filterShows,
} from '../data/catalog';

const PAGE_SIZE = 12;

function FilterChip({ label, active, onClick }) {
  return (
    <button
      type="button"
      className={`chip ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export default function Category({ shows, onOpenShow, onGoUser, onBackToEntry }) {
  const [regionLabel, setRegionLabel] = useState('');
  const [genre, setGenre] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(
    () => filterShows(shows, { genre, regionLabel }),
    [shows, genre, regionLabel],
  );
  const visibleShows = filtered.slice(0, visibleCount);
  const hasFilter = Boolean(regionLabel || genre);

  const pickRegion = (label) => {
    setRegionLabel((prev) => (prev === label ? '' : label));
    setVisibleCount(PAGE_SIZE);
  };

  const pickGenre = (label) => {
    setGenre((prev) => (prev === label ? '' : label));
    setVisibleCount(PAGE_SIZE);
  };

  const clearFilters = () => {
    setRegionLabel('');
    setGenre('');
    setVisibleCount(PAGE_SIZE);
  };

  const summaryParts = [regionLabel, genre].filter(Boolean);

  return (
    <div className="page category-page">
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
          <span className="page-kicker">EXPLORE · 分类片库</span>
        </div>
        <h1>分类</h1>
        <p>按地区和题材，找到今晚想看的那一部。</p>
        <div className="page-head__stats">
          <span>
            <strong>{ALL_CATEGORY_LABELS.length}</strong> 个分类
          </span>
          <i />
          <span>
            <strong>{shows.length}</strong> 部好剧
          </span>
          <i />
          <span>持续更新</span>
        </div>
      </header>

      <section className="filter-card" aria-label="筛选条件">
        <div className="filter-row">
          <div className="filter-row__head">
            <span className="filter-label">
              <span className="filter-label__dot filter-label__dot--blue" />
              地区
            </span>
            {regionLabel ? (
              <button type="button" className="filter-clear" onClick={() => pickRegion(regionLabel)}>
                取消
              </button>
            ) : null}
          </div>
          <div className="chip-scroll" role="group" aria-label="按地区筛选">
            <FilterChip label="全部" active={!regionLabel} onClick={() => pickRegion(regionLabel)} />
            {REGION_CATEGORIES.map((label) => (
              <FilterChip
                key={label}
                label={label}
                active={regionLabel === label}
                onClick={() => pickRegion(label)}
              />
            ))}
          </div>
        </div>

        <div className="filter-divider" />

        <div className="filter-row">
          <div className="filter-row__head">
            <span className="filter-label">
              <span className="filter-label__dot filter-label__dot--pink" />
              题材
            </span>
            <button
              type="button"
              className="filter-toggle"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
            >
              {expanded ? '收起' : '展开全部'}
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
          {expanded ? (
            <div className="chip-grid" role="group" aria-label="按题材筛选">
              <FilterChip label="全部" active={!genre} onClick={() => pickGenre(genre)} />
              {GENRE_CATEGORIES.map((label) => (
                <FilterChip
                  key={label}
                  label={label}
                  active={genre === label}
                  onClick={() => pickGenre(label)}
                />
              ))}
            </div>
          ) : (
            <div className="chip-scroll" role="group" aria-label="按题材筛选">
              <FilterChip label="全部" active={!genre} onClick={() => pickGenre(genre)} />
              {GENRE_CATEGORIES.map((label) => (
                <FilterChip
                  key={label}
                  label={label}
                  active={genre === label}
                  onClick={() => pickGenre(label)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="result-bar">
        <div className="result-bar__text">
          <strong>{filtered.length}</strong>
          <span>
            {summaryParts.length > 0 ? ` 部 · ${summaryParts.join(' / ')}` : ' 部好剧，慢慢挑'}
          </span>
        </div>
        {hasFilter ? (
          <button type="button" className="pill-action" onClick={clearFilters}>
            <X size={12} strokeWidth={2.6} />
            清除筛选
          </button>
        ) : null}
      </div>

      {filtered.length > 0 ? (
        <>
          <div className="show-grid">
            {visibleShows.map((show) => (
              <ShowCard key={show.id} show={show} variant="grid" onOpen={onOpenShow} />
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
            <p className="list-end-note">已经到底啦，去用户页添加更多片源吧</p>
          )}
        </>
      ) : (
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <SearchX size={28} strokeWidth={1.8} />
          </span>
          <h3>这个组合暂时没有片源</h3>
          <p>换一个地区或题材试试，也可以添加自己的数据源，把喜欢的剧都装进来。</p>
          <div className="empty-state__actions">
            {hasFilter ? (
              <button type="button" className="btn btn--soft btn--sm" onClick={clearFilters}>
                清除筛选
              </button>
            ) : null}
            <button type="button" className="btn btn--ghost btn--sm" onClick={onGoUser}>
              <Database size={14} />
              添加数据源
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
