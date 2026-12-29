import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Film, Flower2, Home as HomeIcon, LayoutGrid, LoaderCircle, UserRound } from 'lucide-react';
import Home from './components/Home';
import Category from './components/Category';
import MoviePage from './components/MoviePage';
import Profile from './components/Profile';
import SearchOverlay from './components/SearchOverlay';
import Detail from './components/Detail';
import Player from './components/Player';
import SourceSheet from './components/SourceSheet';
import EntryScreen from './components/EntryScreen';
import MusicPlayer from './components/music/MusicPlayer';
import RecordApp from './components/game/RecordApp';
import ZwlLogo from './components/ZwlLogo';
import { usePersistentState } from './hooks/usePersistentState';
import {
  BUILTIN_SHOWS,
  REGION_GROUPS,
  createFeedSeed,
  getResumeInfo,
} from './data/catalog';
import { LIVE_SOURCE_NAME, buildRegionGroups, loadLiveFeed } from './data/live';
import { loadMovieFeed } from './data/movies';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  buildTheme,
  sanitizeSettings,
} from './lib/theme';
import { isPlainObject } from './lib/storage';
import { updateProgress } from './lib/progress';
import { createSourceId, loadSource } from './lib/sources';

const NAV_ITEMS = [
  { id: 'home', label: '首页', icon: HomeIcon },
  { id: 'movie', label: '电影', icon: Film },
  { id: 'category', label: '分类', icon: LayoutGrid },
  { id: 'user', label: '用户', icon: UserRound },
];

function sanitizeSources(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (source) =>
      source &&
      typeof source === 'object' &&
      typeof source.id === 'string' &&
      typeof source.name === 'string' &&
      typeof source.url === 'string',
  );
}

export default function App() {
  const [screen, setScreen] = useState('entry');
  const [tab, setTab] = useState('home');
  const [homeRegion, setHomeRegion] = useState('kr');
  // 每次打开或刷新页面都会生成新的随机种子，首页的精选与推荐顺序随之变化
  const [feedSeed, setFeedSeed] = useState(() => createFeedSeed());
  const [detailId, setDetailId] = useState(null);
  const [searchShows, setSearchShows] = useState({});
  const [player, setPlayer] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sourceSheetOpen, setSourceSheetOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [sourceStates, setSourceStates] = useState({});
  const [liveFeed, setLiveFeed] = useState({ status: 'loading', feed: null, error: null });
  const [movieFeed, setMovieFeed] = useState({
    status: 'loading',
    movies: [],
    sources: [],
    updatedAt: '',
    error: '',
  });
  const sourceStatesRef = useRef(sourceStates);
  const toastTimerRef = useRef(null);
  const movieRequestRef = useRef(0);

  sourceStatesRef.current = sourceStates;

  const [settings, setSettings] = usePersistentState(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS,
    sanitizeSettings,
  );
  const [favorites, setFavorites] = usePersistentState(
    STORAGE_KEYS.favorites,
    {},
    (value) => (isPlainObject(value) ? value : {}),
  );
  const [progress, setProgress] = usePersistentState(
    STORAGE_KEYS.progress,
    {},
    (value) => (isPlainObject(value) ? value : {}),
  );
  const [sources, setSources] = usePersistentState(STORAGE_KEYS.sources, [], sanitizeSources);

  const theme = useMemo(() => buildTheme(settings), [settings]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.metaColor);
  }, [theme]);

  useEffect(() => {
    return () => window.clearTimeout(toastTimerRef.current);
  }, []);

  const showToast = useCallback((message) => {
    setToast({ id: Date.now() + Math.random(), message });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // 加载默认片源（量子资源 lzm3u8）的静态快照
  useEffect(() => {
    let alive = true;
    loadLiveFeed()
      .then((feed) => {
        if (alive) setLiveFeed({ status: 'ready', feed, error: null });
      })
      .catch((error) => {
        if (alive) setLiveFeed({ status: 'error', feed: null, error: error?.message || '片源加载失败' });
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (liveFeed.status === 'error') {
      showToast('默认片源加载失败，已切换到演示片库');
    }
  }, [liveFeed.status, showToast]);

  const loadMovies = useCallback(() => {
    const requestId = movieRequestRef.current + 1;
    movieRequestRef.current = requestId;
    setMovieFeed({ status: 'loading', movies: [], sources: [], updatedAt: '', error: '' });
    loadMovieFeed()
      .then((feed) => {
        if (movieRequestRef.current !== requestId) return;
        setMovieFeed({
          status: 'ready',
          movies: feed.movies,
          sources: feed.sources,
          updatedAt: feed.updatedAt,
          error: '',
        });
      })
      .catch((error) => {
        if (movieRequestRef.current !== requestId) return;
        setMovieFeed({
          status: 'error',
          movies: [],
          sources: [],
          updatedAt: '',
          error: error?.message || '电影片库加载失败',
        });
      });
  }, []);

  // 电影片库快照在启动时并行加载，不阻塞视频首页
  useEffect(() => {
    loadMovies();
    return () => {
      movieRequestRef.current += 1;
    };
  }, [loadMovies]);

  const loadSourceById = useCallback(async (source, { force = false } = {}) => {
    const existing = sourceStatesRef.current[source.id];
    if (!force && existing && existing.url === source.url && existing.status === 'ready') {
      return existing;
    }
    setSourceStates((prev) => ({
      ...prev,
      [source.id]: {
        status: 'loading',
        kind: prev[source.id]?.kind ?? source.kind,
        items: prev[source.id]?.items ?? [],
        url: source.url,
      },
    }));
    try {
      const result = await loadSource(source);
      const next = {
        status: 'ready',
        kind: result.kind,
        items: result.items,
        url: result.normalizedUrl,
        loadedAt: Date.now(),
      };
      setSourceStates((prev) => ({ ...prev, [source.id]: next }));
      return next;
    } catch (error) {
      setSourceStates((prev) => ({
        ...prev,
        [source.id]: {
          status: 'error',
          kind: prev[source.id]?.kind ?? source.kind,
          items: [],
          url: source.url,
          error: error?.message || '加载失败',
        },
      }));
      throw error;
    }
  }, []);

  // 首次进入或数据源列表变化时，自动连接已启用的自定义片源
  useEffect(() => {
    sources.forEach((source) => {
      if (source.enabled === false) return;
      const existing = sourceStatesRef.current[source.id];
      if (!existing || existing.url !== source.url) {
        loadSourceById(source).catch(() => {});
      }
    });
  }, [sources, loadSourceById]);

  const externalItems = useMemo(() => {
    const items = [];
    const seen = new Set();
    sources.forEach((source) => {
      if (source.enabled === false) return;
      const state = sourceStates[source.id];
      if (!state || !Array.isArray(state.items)) return;
      if (state.status !== 'ready' && state.status !== 'loading') return;
      state.items.forEach((item) => {
        if (item && item.id && !seen.has(item.id)) {
          seen.add(item.id);
          items.push(item);
        }
      });
    });
    return items;
  }, [sources, sourceStates]);

  const liveReady = liveFeed.status === 'ready' && Boolean(liveFeed.feed);
  const liveRegionGroups = useMemo(
    () => (liveReady ? buildRegionGroups(liveFeed.feed) : null),
    [liveReady, liveFeed.feed],
  );
  const regionGroups = liveRegionGroups ?? REGION_GROUPS;
  const baseShows = liveReady ? liveFeed.feed.catalog : BUILTIN_SHOWS;
  const searchShowList = useMemo(() => Object.values(searchShows), [searchShows]);
  const allShows = useMemo(
    () => [...baseShows, ...externalItems, ...searchShowList],
    [baseShows, externalItems, searchShowList],
  );
  const movieShows = movieFeed.movies;
  const showMap = useMemo(
    () => new Map([...allShows, ...movieShows].map((show) => [show.id, show])),
    [allShows, movieShows],
  );

  const detailShow = detailId ? showMap.get(detailId) : null;
  const playerShow = player ? showMap.get(player.showId) : null;
  const anyOverlay = Boolean(detailShow || searchOpen || sourceSheetOpen || playerShow);

  useEffect(() => {
    if (!anyOverlay) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [anyOverlay]);

  const favoriteCount = useMemo(
    () => Object.keys(favorites).filter((id) => showMap.has(id)).length,
    [favorites, showMap],
  );
  const watchedCount = useMemo(
    () => Object.values(progress).filter((entry) => entry && Number(entry.time) > 3).length,
    [progress],
  );

  const handleSettingsChange = useCallback(
    (next) => setSettings(sanitizeSettings(next)),
    [setSettings],
  );

  const handleRegionChange = useCallback((nextRegion) => setHomeRegion(nextRegion), []);

  const handleShuffleFeed = useCallback(() => {
    setFeedSeed(createFeedSeed());
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('已为你换了一批新剧');
  }, [showToast]);

  const handleOpenShow = useCallback(
    (showOrId) => {
      const isObject = typeof showOrId !== 'string';
      const show = isObject ? showOrId : showMap.get(showOrId);
      if (!show) return;
      if (isObject && showMap.get(show.id) !== show) {
        setSearchShows((prev) => (prev[show.id] === show ? prev : { ...prev, [show.id]: show }));
      }
      setSearchOpen(false);
      setDetailId(show.id);
    },
    [showMap],
  );

  const handleCloseDetail = useCallback(() => setDetailId(null), []);

  const handleToggleFavorite = useCallback(
    (show) => {
      if (!show) return;
      const exists = Boolean(favorites[show.id]);
      setFavorites((prev) => {
        const next = { ...prev };
        if (next[show.id]) delete next[show.id];
        else next[show.id] = Date.now();
        return next;
      });
      showToast(exists ? '已取消追剧' : '已加入追剧');
    },
    [favorites, setFavorites, showToast],
  );

  const handlePlayShow = useCallback(
    (show, options = {}) => {
      if (!show) return;
      const info = getResumeInfo(show, progress);
      const episodeIndex = Math.max(0, Number(options.episode ?? info.episode) || 0);
      const startAt = Math.max(0, Number(options.startAt ?? info.startAt) || 0);
      setPlayer({
        showId: show.id,
        episodeIndex,
        startAt,
        session: Date.now(),
      });
    },
    [progress],
  );

  const handleDetailPlay = useCallback(
    (episodeIndex, options = {}) => {
      if (!detailShow) return;
      handlePlayShow(detailShow, {
        episode: episodeIndex,
        startAt: options.startAt ?? 0,
      });
    },
    [detailShow, handlePlayShow],
  );

  const handleSaveProgress = useCallback(
    (showId, entry) => {
      setProgress((prev) => updateProgress(prev, showId, entry));
    },
    [setProgress],
  );

  const handleClosePlayer = useCallback(() => setPlayer(null), []);
  const handleOpenSearch = useCallback(() => setSearchOpen(true), []);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);

  const handleTabChange = useCallback(
    (nextTab) => {
      if (nextTab === tab) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setSearchOpen(false);
      setTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [tab],
  );

  const handleGoUser = useCallback(() => {
    setTab('user');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenSourceSheet = useCallback(() => setSourceSheetOpen(true), []);
  const handleCloseSourceSheet = useCallback(() => setSourceSheetOpen(false), []);

  const handleAddSource = useCallback(
    async (draft) => {
      const tempId = createSourceId();
      const base = {
        id: tempId,
        name: draft.name,
        url: draft.url,
        kind: null,
        enabled: true,
        addedAt: Date.now(),
      };
      const result = await loadSource(base);
      if (!result.items || result.items.length === 0) {
        throw new Error('连接成功，但没有解析到可播放的内容');
      }
      const newSource = {
        ...base,
        url: result.normalizedUrl,
        kind: result.kind,
      };
      setSourceStates((prev) => ({
        ...prev,
        [tempId]: {
          status: 'ready',
          kind: result.kind,
          items: result.items,
          url: result.normalizedUrl,
          loadedAt: Date.now(),
        },
      }));
      setSources((prev) => [...prev, newSource]);
      setSourceSheetOpen(false);
      showToast(`已添加数据源「${draft.name}」`);
    },
    [setSources, showToast],
  );

  const handleToggleSource = useCallback(
    (sourceId) => {
      const target = sources.find((source) => source.id === sourceId);
      if (!target) return;
      const nextEnabled = target.enabled === false;
      setSources((prev) =>
        prev.map((source) =>
          source.id === sourceId ? { ...source, enabled: nextEnabled } : source,
        ),
      );
      showToast(nextEnabled ? `已启用「${target.name}」` : `已停用「${target.name}」`);
    },
    [sources, setSources, showToast],
  );

  const handleDeleteSource = useCallback(
    (source) => {
      if (!source) return;
      setSources((prev) => prev.filter((item) => item.id !== source.id));
      setSourceStates((prev) => {
        const next = { ...prev };
        delete next[source.id];
        return next;
      });
      showToast(`已删除数据源「${source.name}」`);
    },
    [setSources, showToast],
  );

  const handleRetrySource = useCallback(
    (source) => {
      loadSourceById(source, { force: true }).catch(() => {});
    },
    [loadSourceById],
  );

  const handleRefreshSources = useCallback(() => {
    const enabled = sources.filter((source) => source.enabled !== false);
    if (enabled.length === 0) {
      showToast('还没有启用的自定义数据源');
      return;
    }
    enabled.forEach((source) => {
      loadSourceById(source, { force: true }).catch(() => {});
    });
    showToast('正在刷新数据源…');
  }, [loadSourceById, showToast, sources]);

  const handleClearHistory = useCallback(() => {
    setProgress({});
    showToast('观看记录已清空');
  }, [setProgress, showToast]);

  const handleResetAppearance = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
    showToast('已恢复默认外观');
  }, [setSettings, showToast]);

  const handleBackToEntry = useCallback(() => {
    setSearchOpen(false);
    setDetailId(null);
    setPlayer(null);
    setSourceSheetOpen(false);
    setScreen('entry');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleEntrySelect = useCallback((next) => {
    if (next === 'video') {
      setTab('home');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setScreen(next);
  }, []);

  const rootProps = {
    'data-mode': settings.mode,
    'data-pattern': settings.pattern,
    style: theme.style,
  };

  if (screen === 'entry') {
    return (
      <div className="app app--entry" {...rootProps}>
        <EntryScreen onSelect={handleEntrySelect} />
      </div>
    );
  }

  if (screen === 'game') {
    return (
      <div className="app app--immersive" {...rootProps}>
        <MusicPlayer onBack={handleBackToEntry} />
      </div>
    );
  }

  if (screen === 'record') {
    return (
      <div className="app app--immersive" {...rootProps}>
        <RecordApp onBack={handleBackToEntry} />
      </div>
    );
  }

  if (liveFeed.status === 'loading') {
    return (
      <div className="app app--boot" data-mode={settings.mode} data-pattern={settings.pattern} style={theme.style}>
        <div className="boot-screen" role="status" aria-live="polite">
          <span className="brand__mark" aria-hidden="true">
            <Flower2 size={20} strokeWidth={2.3} />
          </span>
          <ZwlLogo className="boot-screen__zwl" />
          <p className="boot-screen__hint">
            <LoaderCircle size={16} className="spin" aria-hidden="true" />
            正在连接片源…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app" data-mode={settings.mode} data-pattern={settings.pattern} style={theme.style}>
      <a className="skip-link" href="#main-stage">
        跳过导航，直达内容
      </a>

      <div id="main-stage" className="stage" key={tab}>
        {tab === 'home' ? (
          <Home
            region={homeRegion}
            onRegionChange={handleRegionChange}
            seed={feedSeed}
            onShuffle={handleShuffleFeed}
            progress={progress}
            showMap={showMap}
            onOpenShow={handleOpenShow}
            onPlayShow={handlePlayShow}
            onGoCategory={() => handleTabChange('category')}
            onOpenSearch={handleOpenSearch}
            externalItems={externalItems}
            regionGroups={regionGroups}
            onBackToEntry={handleBackToEntry}
          />
        ) : null}
        {tab === 'movie' ? (
          <MoviePage
            movies={movieShows}
            status={movieFeed.status}
            error={movieFeed.error}
            updatedAt={movieFeed.updatedAt}
            sourceCount={movieFeed.sources.length}
            onOpenShow={handleOpenShow}
            onGoUser={handleGoUser}
            onRetry={loadMovies}
            onBackToEntry={handleBackToEntry}
          />
        ) : null}
        {tab === 'category' ? (
          <Category
            shows={allShows}
            onOpenShow={handleOpenShow}
            onGoUser={handleGoUser}
            onBackToEntry={handleBackToEntry}
          />
        ) : null}
        {tab === 'user' ? (
          <Profile
            settings={settings}
            onSettingsChange={handleSettingsChange}
            favoritesCount={favoriteCount}
            watchedCount={watchedCount}
            sources={sources}
            sourceStates={sourceStates}
            onToggleSource={handleToggleSource}
            onDeleteSource={handleDeleteSource}
            onRetrySource={handleRetrySource}
            onRefreshSources={handleRefreshSources}
            onAddSource={handleOpenSourceSheet}
            onClearHistory={handleClearHistory}
            onResetAppearance={handleResetAppearance}
            onBackToEntry={handleBackToEntry}
            liveInfo={{
              ready: liveReady,
              count: liveFeed.feed?.catalog?.length ?? 0,
              sourceCount: liveFeed.feed?.sources?.length ?? 1,
              api: liveFeed.feed?.api ?? '',
              updatedAt: liveFeed.feed?.updatedAt ?? '',
              sourceName: liveFeed.feed?.source || LIVE_SOURCE_NAME,
              error: liveFeed.error,
            }}
          />
        ) : null}
      </div>

      <nav className="bottom-nav" aria-label="主导航">
        <div className="bottom-nav__inner">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'is-active' : ''}`}
                onClick={() => handleTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <span className="nav-item__icon" aria-hidden="true">
                  <Icon size={21} strokeWidth={active ? 2.3 : 1.9} />
                </span>
                <span className="nav-item__label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {searchOpen ? (
        <SearchOverlay shows={allShows} onClose={handleCloseSearch} onOpenShow={handleOpenShow} />
      ) : null}

      {detailShow ? (
        <Detail
          show={detailShow}
          progress={progress}
          isFavorite={Boolean(favorites[detailShow.id])}
          allShows={detailShow.region === 'movie' ? movieShows : allShows}
          onClose={handleCloseDetail}
          onPlay={handleDetailPlay}
          onToggleFavorite={handleToggleFavorite}
          onOpenShow={handleOpenShow}
        />
      ) : null}

      {playerShow && player ? (
        <Player
          key={`${player.showId}-${player.session}`}
          show={playerShow}
          initialEpisode={player.episodeIndex}
          startAt={player.startAt}
          autoplayNext={settings.autoplay}
          isFavorite={Boolean(favorites[playerShow.id])}
          allShows={playerShow.region === 'movie' ? movieShows : allShows}
          onClose={handleClosePlayer}
          onSaveProgress={handleSaveProgress}
          onToggleFavorite={handleToggleFavorite}
          onPlayShow={handlePlayShow}
        />
      ) : null}

      {sourceSheetOpen ? (
        <SourceSheet
          existingSources={sources}
          onSubmit={handleAddSource}
          onClose={handleCloseSourceSheet}
        />
      ) : null}

      {toast ? (
        <div className="toast" key={toast.id} role="status" aria-live="polite">
          <span className="toast__icon" aria-hidden="true">
            <Check size={13} strokeWidth={3} />
          </span>
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
