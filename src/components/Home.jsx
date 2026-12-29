import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Flower2,
  LoaderCircle,
  Play,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import HeroCarousel from './HeroCarousel';
import ShowCard from './ShowCard';
import ZwlLogo from './ZwlLogo';
import { getBackdropLayers } from '../data/art';
import {
  GRID_INITIAL,
  REGION_TABS,
  getEpisodeCount,
  getFeaturedShows,
  getFeedShows,
  getGridBatchSize,
  getRankedRail,
  getRegionTab,
} from '../data/catalog';
import { buildContinueList, formatRemaining, formatTime } from '../lib/progress';

function SectionHead({ title, lead, action }) {
  return (
    <div className="section-head">
      <div className="section-head__text">
        <div className="section-head__title-row">
          <span className="section-head__spark" aria-hidden="true">
            <Sparkles size={13} strokeWidth={2.4} />
          </span>
          <h2>{title}</h2>
        </div>
        {lead ? <p>{lead}</p> : null}
      </div>
      {action ? <div className="section-head__action">{action}</div> : null}
    </div>
  );
}

export default function Home({
  region,
  onRegionChange,
  seed,
  onShuffle,
  progress,
  showMap,
  onOpenShow,
  onPlayShow,
  onGoCategory,
  onOpenSearch,
  externalItems,
  regionGroups,
  onBackToEntry,
}) {
  const tab = getRegionTab(region);
  const featured = useMemo(() => getFeaturedShows(region, seed, regionGroups), [region, seed, regionGroups]);
  const feedPool = useMemo(() => getFeedShows(region, seed, regionGroups), [region, seed, regionGroups]);
  const batch = getGridBatchSize(region);

  const [visibleCount, setVisibleCount] = useState(GRID_INITIAL);
  const [loadingMore, setLoadingMore] = useState(false);
  const [railOffset, setRailOffset] = useState(0);

  const sentinelRef = useRef(null);
  const hasScrolledRef = useRef(false);
  const loadTimerRef = useRef(null);

  const ranked = useMemo(
    () => getRankedRail(region, railOffset, 8, seed, regionGroups),
    [region, railOffset, seed, regionGroups],
  );
  const continueList = useMemo(() => buildContinueList(progress, showMap), [progress, showMap]);
  const visibleShows = feedPool.slice(0, visibleCount);
  const hasMore = visibleCount < feedPool.length;

  useEffect(() => {
    setVisibleCount(GRID_INITIAL);
    setLoadingMore(false);
    setRailOffset(0);
    hasScrolledRef.current = false;
    window.clearTimeout(loadTimerRef.current);
  }, [region, seed]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 160) hasScrolledRef.current = true;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(loadTimerRef.current);
  }, []);

  useEffect(() => {
    if (!hasMore || loadingMore) return undefined;
    const node = sentinelRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (!hasScrolledRef.current) return;
        window.clearTimeout(loadTimerRef.current);
        setLoadingMore(true);
        loadTimerRef.current = window.setTimeout(() => {
          setVisibleCount((count) => Math.min(feedPool.length, count + batch));
          setLoadingMore(false);
        }, 680);
      },
      { rootMargin: '0px 0px 160px 0px', threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, region, seed, feedPool.length, batch, visibleCount]);

  const handleTabChange = (key) => {
    if (key === region) return;
    onRegionChange(key);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleReplay = () => {
    window.clearTimeout(loadTimerRef.current);
    hasScrolledRef.current = false;
    setVisibleCount(GRID_INITIAL);
    setRailOffset(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResume = useCallback(
    (item) => {
      onPlayShow(item.show, { episode: item.episode, startAt: item.startAt });
    },
    [onPlayShow],
  );

  return (
    <div className="page home-page">
      <header className="home-header">
        <div className="home-top">
          <div className="home-top__lead">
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
            <button
              type="button"
              className="brand"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="ZWL"
            >
              <span className="brand__mark" aria-hidden="true">
                <Flower2 size={18} strokeWidth={2.3} />
              </span>
              <ZwlLogo className="brand__logo" />
            </button>
          </div>
          <div className="home-top__actions">
            <button
              type="button"
              className="icon-btn icon-btn--shuffle"
              onClick={onShuffle}
              aria-label="换一批电视剧"
              title="换一批电视剧"
            >
              <RefreshCw size={18} strokeWidth={2.1} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--glass"
              onClick={onOpenSearch}
              aria-label="搜索电视剧"
            >
              <Search size={19} strokeWidth={2.1} />
            </button>
          </div>
        </div>
        <div className="region-tabs" role="tablist" aria-label="电视剧地区">
          {REGION_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={region === item.key}
              className={`region-tab ${region === item.key ? 'is-active' : ''}`}
              onClick={() => handleTabChange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <div className="home-lead">
        <div>
          <span className="home-lead__kicker">{tab.kicker} · 今日片单</span>
          <h1>{tab.title}</h1>
        </div>
        <span className="home-lead__auto">
          <ChevronDown size={13} strokeWidth={2.4} />
          下滑自动更新
        </span>
      </div>

      <HeroCarousel
        key={`${region}-${seed}`}
        items={featured}
        tab={tab}
        progress={progress}
        onOpen={onOpenShow}
        onPlay={onPlayShow}
      />

      {continueList.length > 0 ? (
        <section className="section" aria-label="继续观看">
          <SectionHead title="继续观看" lead="接着上次的进度，继续心动" />
          <div className="rail-scroll continue-rail">
            {continueList.map((item) => {
              const pct =
                item.duration > 0 ? Math.min(100, Math.max(3, (item.time / item.duration) * 100)) : 4;
              return (
                <button
                  key={item.show.id}
                  type="button"
                  className="continue-card"
                  onClick={() => handleResume(item)}
                  aria-label={`继续观看《${item.show.title}》第${item.episode + 1}集`}
                >
                  <div
                    className="continue-card__art"
                    style={{ backgroundImage: getBackdropLayers(item.show) }}
                  >
                    <span className="continue-card__play" aria-hidden="true">
                      <Play size={15} fill="currentColor" strokeWidth={0} />
                    </span>
                    <div className="continue-card__overlay">
                      <span className="continue-card__ep">第{item.episode + 1}集</span>
                      <span className="continue-card__title">{item.show.title}</span>
                    </div>
                    <div className="continue-card__bar" aria-hidden="true">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="continue-card__meta">
                    <span>看到 {formatTime(item.time)}</span>
                    <span>
                      {item.duration > item.time
                        ? `还剩 ${formatRemaining(item.duration - item.time)}`
                        : `全${getEpisodeCount(item.show)}集`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="section" aria-label="本周心动榜">
        <SectionHead
          title="本周心动榜"
          lead="大家最近都在追的高分好剧"
          action={
            <button
              type="button"
              className="pill-action"
              onClick={() => setRailOffset((value) => value + 1)}
            >
              <RefreshCw size={12} strokeWidth={2.4} />
              换一批
            </button>
          }
        />
        <div className="rail-scroll" key={`${region}-${seed}-${railOffset}`}>
          {ranked.map((show, index) => (
            <ShowCard
              key={show.id}
              show={show}
              variant="rail"
              rank={index + 1}
              onOpen={onOpenShow}
            />
          ))}
        </div>
      </section>

      {externalItems.length > 0 ? (
        <section className="section" aria-label="来自我的片源">
          <SectionHead title="来自我的片源" lead="你添加的数据源，已同步到这里" />
          <div className="rail-scroll">
            {externalItems.slice(0, 12).map((show) => (
              <ShowCard
                key={show.id}
                show={show}
                variant="rail"
                badge="片源"
                onOpen={onOpenShow}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="section section--feed" aria-label={`${tab.label}推荐列表`}>
        <SectionHead title={tab.gridTitle} lead={tab.gridLead} />
        <div className="show-grid">
          {visibleShows.map((show) => (
            <ShowCard key={show.id} show={show} variant="grid" onOpen={onOpenShow} />
          ))}
          {loadingMore
            ? [0, 1].map((item) => (
                <div className="show-card show-card--grid skeleton-card" key={`skeleton-${item}`} aria-hidden="true">
                  <div className="skeleton-card__poster" />
                  <div className="skeleton-card__line" />
                  <div className="skeleton-card__line skeleton-card__line--short" />
                </div>
              ))
            : null}
        </div>

        <div ref={sentinelRef} className="feed-tail">
          {loadingMore ? (
            <div className="feed-status" role="status">
              <LoaderCircle size={17} className="spin" />
              <span>正在为你寻找下一部{tab.short}…</span>
            </div>
          ) : hasMore ? (
            <div className="feed-status feed-status--hint">
              <ChevronDown size={16} />
              <span>继续向下滑动，自动加载更多{tab.short}</span>
            </div>
          ) : (
            <div className="feed-end">
              <span className="feed-end__icon" aria-hidden="true">
                <Flower2 size={22} strokeWidth={2} />
              </span>
              <p className="feed-end__title">{tab.emptyText}</p>
              <p className="feed-end__sub">
                已为你加载 {feedPool.length} 部{tab.label}，去分类页换换口味吧。
              </p>
              <div className="feed-end__actions">
                <button type="button" className="btn btn--soft btn--sm" onClick={handleReplay}>
                  再看一遍
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={onGoCategory}>
                  去分类逛逛
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
