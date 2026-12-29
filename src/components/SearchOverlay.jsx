import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, LoaderCircle, Search, SearchX, Sparkles, X } from 'lucide-react';
import Poster from './Poster';
import {
  GENRE_CATEGORIES,
  REGION_CATEGORIES,
  SUGGESTED_KEYWORDS,
  filterShows,
  getEpisodeCount,
  normalizeRegionLabel,
} from '../data/catalog';
import { fetchYaohudYingshiDetail, searchYaohudYingshi } from '../lib/sources';

const SEARCH_DEBOUNCE_MS = 350;

const QUICK_LABELS = [
  '国产剧',
  '韩剧',
  '日剧',
  '美剧',
  '英剧',
  '其他',
  '爱情片',
  '悬疑片',
  '喜剧片',
  '古装片',
  '动画片',
  '纪录片',
  '综艺片',
];

function toApiKeyword(text) {
  return GENRE_CATEGORIES.includes(text) ? text.replace(/片$/, '') : text;
}

function resultKey(item) {
  return `${item.source}-${item.n}-${item.id || item.name}`;
}

function toResultShow(item) {
  const regionLabel = normalizeRegionLabel(item.type);
  return {
    id: `yhys-${resultKey(item)}`,
    title: item.name,
    subtitle: item.type || '',
    regionLabel,
    tags: [regionLabel],
    year: Number.parseInt(item.year, 10) || new Date().getFullYear(),
    episodesCount: 1,
    remotePoster: item.pic || undefined,
  };
}

export default function SearchOverlay({ shows, onClose, onOpenShow }) {
  const [query, setQuery] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const [apiState, setApiState] = useState({ status: 'idle', query: '', items: [], error: '' });
  const [openingKey, setOpeningKey] = useState(null);
  const [detailError, setDetailError] = useState('');
  const inputRef = useRef(null);
  const detailAbortRef = useRef(null);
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

  useEffect(() => {
    return () => detailAbortRef.current?.abort();
  }, []);

  // 输入时实时请求妖狐影视接口（/api/v5/yingshi）搜索，防抖并自动取消上一次请求
  useEffect(() => {
    if (!trimmed) {
      setApiState({ status: 'idle', query: '', items: [], error: '' });
      setDetailError('');
      return undefined;
    }
    const controller = new AbortController();
    let cancelled = false;
    const keyword = toApiKeyword(trimmed);
    setApiState({ status: 'loading', query: trimmed, items: [], error: '' });
    setDetailError('');
    const timer = window.setTimeout(() => {
      searchYaohudYingshi(keyword, { signal: controller.signal })
        .then((items) => {
          if (cancelled) return;
          setApiState({ status: 'success', query: trimmed, items, error: '' });
        })
        .catch((error) => {
          if (cancelled || error?.name === 'AbortError') return;
          setApiState({
            status: 'error',
            query: trimmed,
            items: [],
            error: error?.message || '直连妖狐影视接口失败',
          });
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, retryTick]);

  const localResults = useMemo(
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

  const quickLabels = QUICK_LABELS.filter(
    (label) => REGION_CATEGORIES.includes(label) || GENRE_CATEGORIES.includes(label),
  );

  const stateMatches = apiState.query === trimmed;
  const apiLoading = stateMatches && apiState.status === 'loading';
  const apiReady = stateMatches && apiState.status === 'success';
  const apiError = stateMatches && apiState.status === 'error' ? apiState.error : '';
  const apiItems = apiReady ? apiState.items : [];
  const usingApi = apiItems.length > 0;
  const displayItems = usingApi ? apiItems : localResults;
  const fallbackNote =
    !usingApi && !apiLoading && !apiError && apiReady && localResults.length > 0
      ? `妖狐影视接口没有找到「${trimmed}」，已为你匹配站内片库`
      : '';

  const retry = () => setRetryTick((value) => value + 1);

  const handleOpenApiItem = async (item) => {
    if (openingKey) return;
    const key = resultKey(item);
    setOpeningKey(key);
    setDetailError('');
    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;
    try {
      const show = await fetchYaohudYingshiDetail(item, { signal: controller.signal });
      if (controller.signal.aborted) return;
      onOpenShow(show);
      setOpeningKey(null);
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') return;
      setOpeningKey(null);
      setDetailError(error?.message || '获取选集失败，请稍后重试');
    }
  };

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
            placeholder="直接搜索妖狐影视剧名、地区或题材"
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

            <p className="search-tip">
              输入剧名会直接搜索妖狐影视接口（/api/v5/yingshi），点击结果自动获取选集并播放；接口不可用时会匹配站内片库与已添加的数据源。
            </p>
          </>
        ) : (
          <>
            {apiLoading ? (
              <div className="search-status search-status--loading" role="status" aria-live="polite">
                <LoaderCircle size={14} className="spin" aria-hidden="true" />
                正在直连妖狐影视接口搜索「{trimmed}」…
              </div>
            ) : null}

            {apiError ? (
              <div className="search-status search-status--error" role="alert">
                <span>
                  {localResults.length > 0
                    ? `妖狐影视接口直连失败（${apiError}），已为你匹配站内片库`
                    : `妖狐影视接口直连失败：${apiError}`}
                </span>
                <button type="button" className="search-status__retry" onClick={retry}>
                  重试
                </button>
              </div>
            ) : null}

            {fallbackNote ? <p className="search-status">{fallbackNote}</p> : null}

            {detailError ? (
              <div className="search-status search-status--error" role="alert">
                <span>{detailError}</span>
              </div>
            ) : null}

            {displayItems.length > 0 ? (
              <>
                <div className="search-count" data-source={usingApi ? 'yaohud' : 'local'}>
                  {usingApi ? (
                    <>
                      妖狐影视接口找到 <strong>{displayItems.length}</strong> 部与「{trimmed}」相关的剧
                    </>
                  ) : (
                    <>
                      找到 <strong>{displayItems.length}</strong> 部与「{trimmed}」相关的剧
                    </>
                  )}
                </div>
                <div className="search-results">
                  {usingApi
                    ? displayItems.map((item) => {
                        const key = resultKey(item);
                        const loading = openingKey === key;
                        const regionLabel = normalizeRegionLabel(item.type);
                        const tags = Array.from(
                          new Set(
                            [
                              regionLabel,
                              item.area,
                              item.year,
                              item.sourceName ? `来源 ${item.sourceName}` : '',
                            ].filter(Boolean),
                          ),
                        ).slice(0, 4);
                        return (
                          <button
                            key={key}
                            type="button"
                            className={`search-result ${loading ? 'is-loading' : ''}`}
                            data-source="yaohud"
                            disabled={Boolean(openingKey)}
                            aria-busy={loading || undefined}
                            onClick={() => handleOpenApiItem(item)}
                          >
                            <div className="search-result__poster">
                              <Poster show={toResultShow(item)} />
                            </div>
                            <div className="search-result__info">
                              <div className="search-result__head">
                                <h4>{item.name}</h4>
                                <span>
                                  {loading ? '获取选集…' : item.remarks || item.year || '妖狐影视'}
                                </span>
                              </div>
                              <p className="search-result__sub">
                                {[item.type, item.area, item.year].filter(Boolean).join(' · ') ||
                                  '妖狐影视'}
                              </p>
                              <div className="search-result__tags">
                                {tags.map((tag) => (
                                  <span key={tag}>{tag}</span>
                                ))}
                              </div>
                              <p className="search-result__syn">
                                {`来自妖狐影视「${item.sourceName}」资源站，点击直接获取选集并播放。`}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    : displayItems.map((show) => (
                        <button
                          key={show.id}
                          type="button"
                          className="search-result"
                          data-source="local"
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
            ) : !apiLoading ? (
              <div className="empty-state empty-state--search">
                <span className="empty-state__icon" aria-hidden="true">
                  <SearchX size={28} strokeWidth={1.8} />
                </span>
                <h3>没有找到「{trimmed}」相关的剧</h3>
                <p>
                  {apiError
                    ? `妖狐影视接口暂时不可用，可以稍后重试，或换一个关键词。`
                    : '妖狐影视接口和站内片库都没有匹配内容，试试更短的关键词，比如「爱情」「韩剧」或某部剧的名字。'}
                </p>
                <div className="empty-state__actions">
                  <button type="button" className="btn btn--soft btn--sm" onClick={() => setQuery('')}>
                    清空关键词
                  </button>
                  {apiError ? (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={retry}>
                      重新搜索
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
