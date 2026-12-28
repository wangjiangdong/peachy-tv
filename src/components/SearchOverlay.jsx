import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Search, SearchX, Sparkles, X } from 'lucide-react';
import Poster from './Poster';
import {
  GENRE_CATEGORIES,
  REGION_CATEGORIES,
  SUGGESTED_KEYWORDS,
  filterShows,
  getEpisodeCount,
} from '../data/catalog';

const QUICK_LABELS = ['韩剧', '国产剧', '日剧', '爱情片', '悬疑片', '喜剧片', '古装片', '动画片', '纪录片', '综艺片'];

export default function SearchOverlay({ shows, onClose, onOpenShow }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const trimmed = query.trim();

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const results = useMemo(
    () => (trimmed ? filterShows(shows, { query: trimmed }) : []),
    [shows, trimmed],
  );

  const hotKeywords = useMemo(() => {
    const titles = new Set(shows.map((show) => show.title));
    const picked = SUGGESTED_KEYWORDS.filter((keyword) => titles.has(keyword));
    const extras = shows.slice(0, 8).map((show) => show.title);
    for (const title of extras) {
      if (picked.length >= 7) break;
      if (!picked.includes(title)) picked.push(title);
    }
    return picked.slice(0, 7);
  }, [shows]);

  const quickLabels = [
    ...QUICK_LABELS.filter(
      (label) => REGION_CATEGORIES.includes(label) || GENRE_CATEGORIES.includes(label),
    ),
  ];

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="搜索电视剧">
      <div className="search-top">
        <button type="button" className="icon-btn icon-btn--soft" onClick={onClose} aria-label="关闭搜索">
          <ArrowLeft size={19} strokeWidth={2.2} />
        </button>
        <form className="search-field" onSubmit={(event) => event.preventDefault()} role="search">
          <Search size={17} strokeWidth={2.2} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索剧名、地区或题材"
            aria-label="搜索关键词"
            enterKeyHint="search"
            autoComplete="off"
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="清空搜索"
            >
              <X size={13} strokeWidth={2.6} />
            </button>
          ) : null}
        </form>
      </div>

      <div className="search-body">
        {!trimmed ? (
          <>
            <section className="search-block">
              <h3>
                <Sparkles size={14} strokeWidth={2.3} />
                热门搜索
              </h3>
              <div className="search-tags">
                {hotKeywords.map((keyword, index) => (
                  <button
                    key={keyword}
                    type="button"
                    className={`search-tag ${index < 3 ? 'search-tag--hot' : ''}`}
                    onClick={() => setQuery(keyword)}
                  >
                    <span className="search-tag__index">{index + 1}</span>
                    {keyword}
                  </button>
                ))}
              </div>
            </section>

            <section className="search-block">
              <h3>按分类找剧</h3>
              <div className="search-tags">
                {quickLabels.map((label) => (
                  <button
                    key={label}
                    type="button"
                    className="search-tag search-tag--plain"
                    onClick={() => setQuery(label)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <p className="search-tip">可以搜索剧名、英文副标题、地区、题材，也会同步搜索你添加的数据源。</p>
          </>
        ) : results.length > 0 ? (
          <>
            <div className="search-count">
              找到 <strong>{results.length}</strong> 部与「{trimmed}」相关的剧
            </div>
            <div className="search-results">
              {results.map((show) => (
                <button
                  key={show.id}
                  type="button"
                  className="search-result"
                  onClick={() => onOpenShow(show)}
                >
                  <div className="search-result__poster">
                    <Poster show={show} />
                  </div>
                  <div className="search-result__info">
                    <div className="search-result__head">
                      <h4>{show.title}</h4>
                      {show.rating > 0 ? <span>★ {Number(show.rating).toFixed(1)}</span> : null}
                    </div>
                    <p className="search-result__sub">
                      {show.subtitle} · {show.regionLabel} · 全{getEpisodeCount(show)}集
                    </p>
                    <div className="search-result__tags">
                      {show.tags.slice(0, 4).map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                    <p className="search-result__syn">{show.synopsis}</p>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state empty-state--search">
            <span className="empty-state__icon" aria-hidden="true">
              <SearchX size={28} strokeWidth={1.8} />
            </span>
            <h3>没有找到「{trimmed}」相关的剧</h3>
            <p>试试更短的关键词，比如「爱情」「韩剧」或某部剧的名字。</p>
            <div className="empty-state__actions">
              <button type="button" className="btn btn--soft btn--sm" onClick={() => setQuery('')}>
                清空关键词
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
