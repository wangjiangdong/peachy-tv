import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Disc3,
  Heart,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ZwlLogo from '../ZwlLogo';
import AnimeGirl from './AnimeGirl';
import { usePersistentState } from '../../hooks/usePersistentState';
import { STORAGE_KEYS } from '../../lib/theme';
import { askDemonAi, parseSongSuggestions, OMNIROUTE_GITHUB_URL } from '../../lib/omniroute';
import {
  HOT_CHART_PAGES,
  MUSIC_GENRES,
  MUSIC_SOURCES,
  MUSIC_TAGS,
  PLAYER_TRACKS,
  QUICK_SEARCHES,
  TOP_CHART_LIMIT,
  TOP_CHART_PAGE_SIZE,
  classifyMusic,
  createSynthPlayer,
  deriveMusicTags,
  fetchHotChart,
  fetchMusicList,
  fetchRecommendations,
  formatMusicTime,
  getGenre,
  getMusicTag,
  hotChartTrackKey,
  isFavoriteTrack,
  loadMusicSnapshot,
  mergeRecentlyPlayed,
  pickRecommendTagIds,
  pickSnapshotRecommendations,
  resolveTrackPlayUrl,
  toggleFavoriteTrack,
} from '../../lib/music';

const FALLBACK_TRACK = {
  ...PLAYER_TRACKS[0],
  id: 'fallback-qinghuaci',
  source: 'kg',
  query: '青花瓷 周杰伦',
  index: 0,
  album: '',
  artwork: '',
  tags: deriveMusicTags(PLAYER_TRACKS[0].title),
  playedAt: 0,
};

const TAB_DEFS = [
  { id: 'recommend', label: '推荐', icon: Sparkles },
  { id: 'top', label: 'TOP排行榜', icon: Trophy },
  { id: 'favorites', label: '收藏', icon: Heart },
];

function sanitizeMusicTrack(value) {
  if (!value || typeof value !== 'object') return null;
  const title = String(value.title || '').trim();
  if (!title) return null;
  const artist = String(value.artist || '未知歌手').trim() || '未知歌手';
  const album = String(value.album || '').trim();
  const source = MUSIC_SOURCES[value.source] ? value.source : 'kg';
  const rawTags = Array.isArray(value.tags) ? value.tags.filter((id) => MUSIC_TAGS[id]) : [];
  const tags = rawTags.length ? rawTags : deriveMusicTags({ title, artist, album });
  const genreId = MUSIC_GENRES[value.genreId] ? value.genreId : classifyMusic(title).id;
  return {
    id: String(value.id || `${source}:${title}|${artist}`),
    title,
    artist,
    album,
    source,
    query: String(value.query || `${title} ${artist}`.trim()),
    index: Number(value.index) > 0 ? Math.floor(Number(value.index)) : 0,
    artwork: typeof value.artwork === 'string' ? value.artwork : '',
    artworkAlt: typeof value.artworkAlt === 'string' ? value.artworkAlt : '',
    tags,
    genreId,
    duration: Number(value.duration) > 0 ? Number(value.duration) : 0,
    playedAt: Number(value.playedAt) > 0 ? Number(value.playedAt) : 0,
  };
}

function sanitizeMusicSettings(value) {
  const raw = value && typeof value === 'object' ? value : {};
  const volumeNumber = Number(raw.volume);
  const volume = Number.isFinite(volumeNumber) ? Math.max(0, Math.min(1, volumeNumber)) : 0.75;
  const favorites = Array.isArray(raw.favorites)
    ? raw.favorites.map(sanitizeMusicTrack).filter(Boolean).slice(0, 100)
    : [];
  const history = Array.isArray(raw.history)
    ? raw.history.map(sanitizeMusicTrack).filter(Boolean).slice(0, 12)
    : [];
  return { volume, favorites, history };
}

function friendlyMusicError(error, fallback) {
  const message = String(error?.message || '').trim();
  return /[\u4e00-\u9fff]/.test(message) ? message : fallback;
}

function TrackCover({ track, className = '' }) {
  const primary = typeof track.artwork === 'string' ? track.artwork : '';
  const fallback = typeof track.artworkAlt === 'string' ? track.artworkAlt : '';
  const candidates = [primary, fallback].filter(
    (value, index, list) => value && list.indexOf(value) === index,
  );
  const [src, setSrc] = useState(candidates[0] || '');
  const [dead, setDead] = useState(false);
  const attemptRef = useRef(0);
  const retryTimerRef = useRef(0);

  useEffect(() => {
    attemptRef.current = 0;
    setDead(false);
    setSrc(candidates[0] || '');
    return () => {
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
    // 仅在歌曲标识或候选封面变化时重置
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.id, primary, fallback]);

  if (!src || dead) return null;

  function handleError() {
    const next = attemptRef.current + 1;
    attemptRef.current = next;
    if (next < candidates.length) {
      setSrc(candidates[next]);
      return;
    }
    if (next === candidates.length) {
      const target = candidates[candidates.length - 1];
      const sep = target.includes('?') ? '&' : '?';
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = window.setTimeout(
        () => setSrc(`${target}${sep}_r=${Date.now()}`),
        200 + Math.min(Number(track.index) || 0, 24) * 110,
      );
      return;
    }
    setDead(true);
  }

  return (
    <img
      className={className || undefined}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={handleError}
    />
  );
}

function SongList({
  tracks,
  list,
  currentId,
  playing,
  favorites,
  onPlay,
  onFavorite,
  ranked = false,
  showSource = false,
}) {
  return (
    <ul className="music-list" aria-label="歌曲列表">
      {tracks.map((track, index) => {
        const active = track.id === currentId;
        const favorite = favorites.some((item) => item.id === track.id);
        const source = MUSIC_SOURCES[track.source] || MUSIC_SOURCES.kg;
        const firstTag = getMusicTag(track.tags?.[0]);
        const rank = ranked ? track.rank || index + 1 : 0;
        return (
          <li
            key={track.id}
            className={`music-song ${active ? 'is-active' : ''} ${ranked && rank <= 3 ? 'is-podium' : ''}`}
            data-testid="music-song"
            data-track-id={track.id}
            data-source={track.source}
          >
            <button
              type="button"
              className="music-song__main"
              onClick={() => onPlay(track, list)}
              aria-label={`${active && playing ? '暂停' : '播放'} ${track.title}`}
              aria-current={active ? 'true' : undefined}
            >
              {ranked ? (
                <span className={`music-song__rank music-song__rank--${Math.min(rank, 4)}`} aria-label={`第 ${rank} 名`}>
                  {rank}
                </span>
              ) : (
                <span className="music-song__rank music-song__rank--dot" aria-hidden="true">
                  {active && playing ? (
                    <span className="mp-eq"><i /><i /><i /></span>
                  ) : (
                    <Play size={13} />
                  )}
                </span>
              )}
              <span
                className="music-song__cover"
                style={{ '--song-color': firstTag?.color || '#B79CFF' }}
              >
                <TrackCover track={track} />
                <Music2 size={18} aria-hidden="true" />
              </span>
              <span className="music-song__text">
                <strong>{track.title}</strong>
                <em>
                  {track.artist}
                  {track.album ? ` · ${track.album}` : ''}
                </em>
                <span className="music-song__tags">
                  {showSource ? (
                    <i className="music-song__source" style={{ '--source-color': source.color }}>
                      {source.label}
                    </i>
                  ) : null}
                  {(track.tags || []).slice(0, 3).map((tagId) => {
                    const tag = getMusicTag(tagId);
                    return tag ? (
                      <i
                        key={tagId}
                        className="music-tag music-tag--small"
                        style={{ '--tag-color': tag.color }}
                      >
                        {tag.label}
                      </i>
                    ) : null;
                  })}
                  {track.reasonTag && getMusicTag(track.reasonTag) ? (
                    <i className="music-reason">同标签 · {getMusicTag(track.reasonTag).label}</i>
                  ) : null}
                </span>
              </span>
            </button>
            <button
              type="button"
              className={`music-fav ${favorite ? 'is-active' : ''}`}
              onClick={() => onFavorite(track)}
              aria-label={favorite ? `取消收藏《${track.title}》` : `收藏《${track.title}》`}
              aria-pressed={favorite}
            >
              <Heart size={17} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function MusicPlayer({ onBack }) {
  const [settings, setSettings] = usePersistentState(
    STORAGE_KEYS.music,
    { volume: 0.75, favorites: [], history: [] },
    sanitizeMusicSettings,
  );
  const volume = settings.volume;
  const favorites = settings.favorites;
  const history = settings.history;

  const [activeTab, setActiveTab] = useState('recommend');
  const [tracksQueue, setTracksQueue] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [playback, setPlayback] = useState({ status: 'idle', source: '', message: '' });
  const [progress, setProgress] = useState({ current: 0, duration: 0 });

  const [recommend, setRecommend] = useState({
    status: 'loading',
    tracks: [],
    tags: [],
    basedOn: '',
    error: '',
    fromSnapshot: false,
  });
  const [recNonce, setRecNonce] = useState(0);
  const [top, setTop] = useState({
    status: 'loading',
    tracks: [],
    sources: { kg: false, tidal: false, wy: false },
    error: '',
    fromSnapshot: false,
  });
  const [topNonce, setTopNonce] = useState(0);
  const [topVisible, setTopVisible] = useState(TOP_CHART_PAGE_SIZE);
  const [topPageCount, setTopPageCount] = useState(0);
  const [topMoreLoading, setTopMoreLoading] = useState(false);
  const [topMoreError, setTopMoreError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchState, setSearchState] = useState({ status: 'idle', query: '', tracks: [], error: '' });
  const [aiMood, setAiMood] = useState('');
  const [aiDj, setAiDj] = useState({ status: 'idle', message: '' });

  const audioRef = useRef(null);
  const synthRef = useRef(null);
  const tokenRef = useRef(0);
  const nextTrackRef = useRef(null);
  const lastVolumeRef = useRef(volume > 0 ? volume : 0.75);
  const historyRef = useRef(history);
  const playUrlCacheRef = useRef(new Map());
  const searchTokenRef = useRef(0);
  const topRequestRef = useRef(0);
  const topBusyRef = useRef(false);
  const topSentinelRef = useRef(null);
  const loadMoreTopRef = useRef(null);
  historyRef.current = history;

  const recSignature = useMemo(
    () => history.slice(0, 3).map((track) => track.id).join('|'),
    [history],
  );

  const searchActive = searchState.status === 'ready' && searchState.tracks.length > 0;
  const activeList = useMemo(() => {
    if (activeTab === 'top') return top.tracks;
    if (activeTab === 'favorites') return favorites;
    if (searchActive) return searchState.tracks;
    return recommend.tracks;
  }, [activeTab, favorites, recommend.tracks, searchActive, searchState.tracks, top.tracks]);

  const displayTrack =
    currentTrack || activeList[0] || recommend.tracks[0] || top.tracks[0] || FALLBACK_TRACK;
  const displayFavorite = isFavoriteTrack(favorites, displayTrack.id);
  const genre = getGenre(displayTrack.genreId);
  const isPlaying = playback.status === 'playing';
  const searching = searchState.status === 'searching';
  const statusLabel =
    playback.status === 'loading'
      ? '正在连接音乐…'
      : playback.status === 'playing'
        ? playback.source === 'online'
          ? '在线播放'
          : '本地旋律'
        : playback.status === 'paused'
          ? '已暂停'
          : playback.status === 'blocked'
            ? '点击播放继续'
            : playback.status === 'error'
              ? '播放失败'
              : '准备就绪';

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      try {
        audio.pause();
        audio.removeAttribute('src');
        audio.load?.();
      } catch {
        // 忽略
      }
    }
  }, []);

  const stopSynth = useCallback(() => {
    const synth = synthRef.current;
    synthRef.current = null;
    try {
      synth?.stop?.();
    } catch {
      // 忽略
    }
  }, []);

  useEffect(
    () => () => {
      tokenRef.current += 1;
      stopAudio();
      stopSynth();
    },
    [stopAudio, stopSynth],
  );

  // 加载 TOP 热歌榜（酷狗 + Tidal 合并排行；接口不可用时回退每周自动刷新的快照）
  useEffect(() => {
    let cancelled = false;
    const requestId = topRequestRef.current + 1;
    topRequestRef.current = requestId;
    topBusyRef.current = false;
    setTopVisible(TOP_CHART_PAGE_SIZE);
    setTopPageCount(0);
    setTopMoreLoading(false);
    setTopMoreError('');
    setTop((prev) => ({ ...prev, status: 'loading', error: '' }));
    fetchHotChart({ queries: HOT_CHART_PAGES[0], limit: TOP_CHART_LIMIT })
      .then((result) => {
        if (cancelled || topRequestRef.current !== requestId) return;
        setTopPageCount(1);
        setTop({
          status: 'ready',
          tracks: result.tracks.slice(0, TOP_CHART_LIMIT),
          sources: result.sources,
          error: '',
          fromSnapshot: false,
        });
      })
      .catch(async (error) => {
        const snapshot = await loadMusicSnapshot().catch(() => null);
        if (cancelled || topRequestRef.current !== requestId) return;
        if (snapshot?.hotChart?.length) {
          setTopPageCount(HOT_CHART_PAGES.length);
          setTop({
            status: 'ready',
            tracks: snapshot.hotChart.slice(0, TOP_CHART_LIMIT),
            sources: snapshot.hotChartSources,
            error: '',
            fromSnapshot: true,
          });
          return;
        }
        setTop({
          status: 'error',
          tracks: [],
          sources: { kg: false, tidal: false, wy: false },
          error: friendlyMusicError(error, '热门榜单暂时没有连上，稍后再试试～'),
          fromSnapshot: false,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [topNonce]);

  // 根据近期听过的歌曲标签推送相似音乐（接口不可用时从每周快照的标签歌曲池挑选）
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      setRecommend((prev) => ({
        ...prev,
        status: prev.tracks.length ? 'refreshing' : 'loading',
        error: '',
      }));
      fetchRecommendations({ history: historyRef.current, refresh: recNonce })
        .then((result) => {
          if (cancelled) return;
          setRecommend({
            status: 'ready',
            tracks: result.tracks,
            tags: result.tags,
            basedOn: result.basedOn,
            error: '',
            fromSnapshot: false,
          });
        })
        .catch(async (error) => {
          const snapshot = await loadMusicSnapshot().catch(() => null);
          if (cancelled) return;
          const fallback = snapshot
            ? pickSnapshotRecommendations(snapshot, historyRef.current, recNonce)
            : null;
          if (fallback?.tracks?.length) {
            setRecommend({
              status: 'ready',
              tracks: fallback.tracks,
              tags: fallback.tags,
              basedOn: fallback.basedOn,
              error: '',
              fromSnapshot: true,
            });
            return;
          }
          setRecommend((prev) => ({
            ...prev,
            status: 'error',
            error: friendlyMusicError(error, '推荐暂时走丢了，稍后再试试～'),
            fromSnapshot: false,
          }));
        });
    }, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [recSignature, recNonce]);

  // 播放中定时刷新进度条；本地旋律播放到结尾自动切下一首
  useEffect(() => {
    if (playback.status !== 'playing') return undefined;
    const tick = () => {
      if (playback.source === 'online' && audioRef.current) {
        const audio = audioRef.current;
        const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
        setProgress({ current: audio.currentTime || 0, duration });
      } else if (playback.source === 'local' && synthRef.current) {
        const duration = synthRef.current.getDuration();
        const current = synthRef.current.getTime();
        setProgress({ current, duration });
        if (current >= duration - 0.05) {
          nextTrackRef.current?.();
        }
      }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [playback.status, playback.source]);

  function toggleFavorite(track) {
    if (!track) return;
    setSettings((prev) => ({
      ...prev,
      favorites: toggleFavoriteTrack(prev.favorites || [], track),
    }));
  }

  function recordPlayed(track) {
    if (!track) return;
    const entry = {
      ...track,
      tags: Array.isArray(track.tags) && track.tags.length ? track.tags : deriveMusicTags(track),
      playedAt: Date.now(),
    };
    setSettings((prev) => ({
      ...prev,
      history: mergeRecentlyPlayed(prev.history || [], entry),
    }));
  }

  function applyVolume(value) {
    const level = Math.max(0, Math.min(1, Number(value)));
    const safe = Number.isFinite(level) ? level : 0;
    if (safe > 0) lastVolumeRef.current = safe;
    setSettings((prev) => ({ ...prev, volume: safe }));
    if (audioRef.current) {
      try {
        audioRef.current.volume = safe;
      } catch {
        // 忽略
      }
    }
    synthRef.current?.setVolume?.(safe);
  }

  function toggleMute() {
    if (volume > 0) {
      applyVolume(0);
    } else {
      applyVolume(lastVolumeRef.current || 0.75);
    }
  }

  function startLocalMelody(track, token) {
    const synth = createSynthPlayer(track.genreId || classifyMusic(track.title).id, { volume });
    if (tokenRef.current !== token) {
      synth?.stop?.();
      return false;
    }
    if (!synth) {
      setPlayback({
        status: 'error',
        source: '',
        message: '当前设备不支持音频播放，请换一个浏览器试试～',
      });
      return false;
    }
    synthRef.current = synth;
    setProgress({ current: 0, duration: synth.getDuration() });
    setPlayback({
      status: 'playing',
      source: 'local',
      message: '在线音乐暂时不可用，已切换为本地旋律',
    });
    return true;
  }

  function playOnline(playUrl, token) {
    return new Promise((resolve) => {
      const audio = new Audio(playUrl);
      audio.preload = 'auto';
      audio.volume = volume;
      audioRef.current = audio;
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      audio.addEventListener('ended', () => {
        if (tokenRef.current !== token || audioRef.current !== audio) return;
        nextTrackRef.current?.();
      });
      audio.addEventListener('error', () => {
        if (tokenRef.current !== token || audioRef.current !== audio) return;
        finish({ ok: false, reason: 'error' });
      });
      audio
        .play()
        .then(() => {
          if (tokenRef.current !== token || audioRef.current !== audio) {
            try {
              audio.pause();
            } catch {
              // 忽略
            }
            finish({ ok: false, reason: 'stale' });
            return;
          }
          finish({ ok: true });
        })
        .catch((error) => {
          if (tokenRef.current !== token || audioRef.current !== audio) {
            finish({ ok: false, reason: 'stale' });
            return;
          }
          if (error?.name === 'NotAllowedError') {
            finish({ ok: false, reason: 'blocked' });
            return;
          }
          if (audioRef.current === audio) audioRef.current = null;
          try {
            audio.pause();
          } catch {
            // 忽略
          }
          finish({ ok: false, reason: 'error' });
        });
    });
  }

  async function playTrack(rawTrack, list = null) {
    const track = rawTrack;
    if (!track) return;
    const token = ++tokenRef.current;
    stopAudio();
    stopSynth();
    const baseQueue =
      Array.isArray(list) && list.length ? list : tracksQueue.length ? tracksQueue : [track];
    const nextQueue = baseQueue.some((item) => item.id === track.id)
      ? baseQueue
      : [track, ...baseQueue];
    setTracksQueue(nextQueue);
    setCurrentTrack(track);
    setProgress({ current: 0, duration: 0 });
    setPlayback({ status: 'loading', source: '', message: '正在连接音乐…' });

    let playUrl = '';
    const cached = playUrlCacheRef.current.get(track.id);
    if (cached && Date.now() - cached.at < 5 * 60 * 1000) playUrl = cached.url;
    if (!playUrl) {
      try {
        const resolved = await resolveTrackPlayUrl(track);
        if (tokenRef.current !== token) return;
        if (resolved?.url) {
          playUrl = resolved.url;
          playUrlCacheRef.current.set(track.id, { url: playUrl, at: Date.now() });
        }
      } catch {
        if (tokenRef.current !== token) return;
      }
    }
    if (tokenRef.current !== token) return;

    if (playUrl) {
      const result = await playOnline(playUrl, token);
      if (tokenRef.current !== token) return;
      if (result.ok) {
        setPlayback({ status: 'playing', source: 'online', message: '' });
        recordPlayed(track);
        return;
      }
      if (result.reason === 'blocked') {
        setPlayback({
          status: 'blocked',
          source: 'online',
          message: '浏览器拦截了自动播放，点击播放按钮继续',
        });
        return;
      }
      stopAudio();
      if (tokenRef.current !== token) return;
    }

    const localStarted = startLocalMelody(track, token);
    if (localStarted && tokenRef.current === token) recordPlayed(track);
  }

  function playNext() {
    const list = tracksQueue.length ? tracksQueue : activeList;
    if (!list.length) return;
    const index = list.findIndex((item) => item.id === (currentTrack?.id || displayTrack.id));
    const next = list[(index + 1 + list.length) % list.length];
    playTrack(next, list);
  }

  function playPrev() {
    const list = tracksQueue.length ? tracksQueue : activeList;
    if (!list.length) return;
    const index = list.findIndex((item) => item.id === (currentTrack?.id || displayTrack.id));
    const prev = list[(index - 1 + list.length) % list.length];
    playTrack(prev, list);
  }

  nextTrackRef.current = playNext;

  function startPlayback() {
    const list = activeList.length ? activeList : tracksQueue.length ? tracksQueue : [displayTrack];
    const first =
      currentTrack || list[0] || recommend.tracks[0] || top.tracks[0] || FALLBACK_TRACK;
    playTrack(first, list);
  }

  function togglePlay() {
    if (playback.status === 'loading') return;
    if (playback.status === 'playing') {
      if (playback.source === 'online' && audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // 忽略
        }
      } else if (playback.source === 'local') {
        synthRef.current?.pause?.();
      }
      setPlayback((prev) => ({ ...prev, status: 'paused' }));
      return;
    }
    if (playback.status === 'paused') {
      if (playback.source === 'online' && audioRef.current) {
        audioRef.current
          .play()
          .then(() => setPlayback((prev) => ({ ...prev, status: 'playing' })))
          .catch(() => setPlayback((prev) => ({ ...prev, status: 'blocked' })));
      } else if (playback.source === 'local' && synthRef.current) {
        synthRef.current.play?.();
        setPlayback((prev) => ({ ...prev, status: 'playing' }));
      }
      return;
    }
    if (playback.status === 'blocked') {
      const audio = audioRef.current;
      if (audio) {
        audio
          .play()
          .then(() => setPlayback((prev) => ({ ...prev, status: 'playing', message: '' })))
          .catch(() => {
            // 仍然被拦截时保持提示
          });
      }
      return;
    }
    startPlayback();
  }

  function handleRowPlay(track, list) {
    if (currentTrack?.id === track.id) {
      togglePlay();
      return;
    }
    playTrack(track, list);
  }

  function handleSeek(event) {
    const value = Number(event.target.value);
    if (!Number.isFinite(value)) return;
    if (playback.source === 'online' && audioRef.current) {
      try {
        audioRef.current.currentTime = value;
      } catch {
        // 忽略
      }
      setProgress((prev) => ({ ...prev, current: value }));
    }
  }

  // 依次尝试酷狗、Tidal、网易云：任一来源有结果就返回，全部失败才报错
  async function searchMusicSources(query, token) {
    const errors = [];
    for (const source of ['kg', 'tidal', 'wy']) {
      try {
        const results = await fetchMusicList(
          source,
          query,
          source === 'wy' ? { limit: 4 } : undefined,
        );
        if (token !== searchTokenRef.current) return [];
        if (results.length) return results;
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length >= 3) throw errors[errors.length - 1];
    return [];
  }

  async function runSearch(rawQuery) {
    const query = String(rawQuery ?? '').trim().slice(0, 40);
    if (!query) return;
    const token = ++searchTokenRef.current;
    setAiDj({ status: 'idle', message: '' });
    setSearchQuery(query);
    setActiveTab('recommend');
    setSearchState({ status: 'searching', query, tracks: [], error: '' });
    try {
      const tracks = await searchMusicSources(query, token);
      if (token !== searchTokenRef.current) return;
      setSearchState({
        status: 'ready',
        query,
        tracks,
        error: tracks.length ? '' : '没有找到相关歌曲，换个关键词试试～',
      });
    } catch {
      if (token !== searchTokenRef.current) return;
      setSearchState({
        status: 'error',
        query,
        tracks: [],
        error: '搜索暂时没有回应，稍后再试试～',
      });
    }
  }

  // AI 点歌：优先 OmniRoute，不可用时自动走免密钥在线 AI，再按心情推荐歌名搜索歌曲
  async function runAiPick(event) {
    event?.preventDefault?.();
    if (aiDj.status === 'loading') return;
    const mood = aiMood.trim() || '随便来几首好听的歌';
    const token = ++searchTokenRef.current;
    setActiveTab('recommend');
    setAiDj({ status: 'loading', message: `AI 正在为「${mood}」挑歌…` });
    try {
      const { reply, provider } = await askDemonAi(
        [
          {
            role: 'system',
            content:
              '你是音乐推荐助手。根据用户心情只推荐 3 首歌，每行严格按「歌名 - 歌手」输出，不要编号和多余解释。',
          },
          { role: 'user', content: mood },
        ],
        { timeoutMs: 20000 },
      );
      if (token !== searchTokenRef.current) return;
      const suggestions = parseSongSuggestions(reply, 3);
      if (!suggestions.length) throw new Error('AI 没有返回可识别的歌名，换个心情试试～');
      const tracks = [];
      const seen = new Set();
      for (const suggestion of suggestions) {
        const queryText = suggestion.artist
          ? `${suggestion.title} ${suggestion.artist}`
          : suggestion.title;
        let found = null;
        for (const source of ['kg', 'wy']) {
          try {
            const list = await fetchMusicList(
              source,
              queryText,
              source === 'wy' ? { limit: 2 } : undefined,
            );
            if (token !== searchTokenRef.current) return;
            const target = suggestion.title.toLowerCase();
            const match =
              list.find((item) => {
                const title = String(item.title || '').toLowerCase();
                return title.includes(target) || target.includes(title);
              }) || list[0];
            if (match) {
              found = match;
              break;
            }
          } catch {
            // 尝试下一个音乐来源
          }
        }
        if (token !== searchTokenRef.current) return;
        if (found && !seen.has(found.id)) {
          seen.add(found.id);
          tracks.push(found);
        }
      }
      if (!tracks.length) throw new Error('音乐接口暂时搜不到这些歌，换个心情试试～');
      const label = `AI 点歌 · ${mood}`;
      const providerLabel = provider === 'omniroute' ? 'OmniRoute' : '在线 AI';
      setAiDj({
        status: 'ready',
        message: `${providerLabel} 为「${mood}」挑了 ${tracks.length} 首歌`,
      });
      setSearchQuery(label);
      setSearchState({ status: 'ready', query: label, tracks, error: '', aiPick: true });
    } catch (error) {
      if (token !== searchTokenRef.current) return;
      setAiDj({
        status: 'error',
        message: friendlyMusicError(
          error,
          'AI 暂时连不上，网络恢复后再试试～',
        ),
      });
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    runSearch(searchQuery);
  }

  function clearSearch() {
    searchTokenRef.current += 1;
    setSearchQuery('');
    setAiDj({ status: 'idle', message: '' });
    setSearchState({ status: 'idle', query: '', tracks: [], error: '' });
  }

  const progressMax = progress.duration > 0 ? progress.duration : 1;
  const progressValue = Math.min(progress.current, progressMax);
  const recommendLoading = recommend.status === 'loading' || recommend.status === 'refreshing';
  const topLoading = top.status === 'loading';
  const displayTags = displayTrack.tags || [];
  const topSources = Object.values(MUSIC_SOURCES)
    .filter((source) => top.sources[source.id])
    .map((source) => source.label);
  const topTotal = Math.min(top.tracks.length, TOP_CHART_LIMIT);
  const visibleTopCount = Math.min(topVisible, topTotal);
  const visibleTopTracks = top.tracks.slice(0, visibleTopCount);
  const topHasMore =
    visibleTopCount < topTotal ||
    (!top.fromSnapshot &&
      topTotal < TOP_CHART_LIMIT &&
      topPageCount < HOT_CHART_PAGES.length);

  // 下滑加载更多：先展示已拉到的歌曲，用完后继续按榜单分页拉取，最多到第 50 名
  async function loadMoreTop() {
    if (topBusyRef.current || top.status !== 'ready' || !top.tracks.length) return;
    if (visibleTopCount < topTotal) {
      setTopMoreError('');
      setTopVisible(Math.min(visibleTopCount + TOP_CHART_PAGE_SIZE, topTotal));
      return;
    }
    if (
      top.fromSnapshot ||
      topTotal >= TOP_CHART_LIMIT ||
      topPageCount >= HOT_CHART_PAGES.length
    ) {
      return;
    }
    topBusyRef.current = true;
    setTopMoreLoading(true);
    setTopMoreError('');
    const requestId = topRequestRef.current;
    try {
      let page = topPageCount;
      let tracks = top.tracks;
      let sources = top.sources;
      let added = 0;
      while (added === 0 && page < HOT_CHART_PAGES.length && tracks.length < TOP_CHART_LIMIT) {
        const exclude = new Set(tracks.map((track) => hotChartTrackKey(track)));
        const result = await fetchHotChart({
          queries: HOT_CHART_PAGES[page],
          includeWy: false,
          exclude,
          startRank: tracks.length + 1,
          limit: TOP_CHART_LIMIT - tracks.length,
        });
        page += 1;
        if (topRequestRef.current !== requestId) return;
        if (result.tracks.length) {
          tracks = [...tracks, ...result.tracks].slice(0, TOP_CHART_LIMIT);
          sources = {
            kg: sources.kg || result.sources.kg,
            tidal: sources.tidal || result.sources.tidal,
            wy: sources.wy || result.sources.wy,
          };
          added = result.tracks.length;
        }
      }
      setTopPageCount(page);
      if (added > 0) {
        setTop((prev) => ({ ...prev, tracks, sources }));
        setTopVisible(Math.min(topVisible + TOP_CHART_PAGE_SIZE, tracks.length));
      }
    } catch (error) {
      if (topRequestRef.current === requestId) {
        setTopMoreError(friendlyMusicError(error, '加载更多失败'));
      }
    } finally {
      if (topRequestRef.current === requestId) setTopMoreLoading(false);
      topBusyRef.current = false;
    }
  }

  loadMoreTopRef.current = loadMoreTop;

  // 滚动到 TOP 榜单底部时自动加载更多（最多前 50 名）
  useEffect(() => {
    if (activeTab !== 'top' || !topHasMore || topMoreError) return undefined;
    const node = topSentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMoreTopRef.current?.();
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    activeTab,
    topHasMore,
    topMoreError,
    visibleTopCount,
    topTotal,
    topPageCount,
    topMoreLoading,
    top.status,
    top.fromSnapshot,
    top.tracks,
  ]);

  return (
    <div className="music-shell music-shell--anime">
      <header className="game-topbar music-topbar">
        <button type="button" className="game-back" onClick={onBack} aria-label="返回入口">
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <div className="game-brand">
          <ZwlLogo className="game-brand__logo" decorative />
        </div>
        <span className="music-chip" title="ZWL 次元音乐盒">
          <Music2 size={14} aria-hidden="true" />
          <span>音乐</span>
        </span>
      </header>

      <main className="music-main">
        <section className="music-hero" aria-label="次元音乐盒">
          <div className="music-hero__text">
            <p className="record-kicker">ZWL · ANIME MUSIC</p>
            <h1>次元音乐盒</h1>
            <p className="music-hero__desc">樱粉色的心动旋律，把今天的好心情装进口袋～</p>
            <ul className="music-hero__pills" aria-label="音乐特色">
              <li><Sparkles size={12} aria-hidden="true" /> 标签推荐</li>
              <li><Trophy size={12} aria-hidden="true" /> TOP 热歌榜</li>
              <li><Heart size={12} aria-hidden="true" /> 心动收藏</li>
              <li><Sparkles size={12} aria-hidden="true" /> 网易云 · OmniRoute AI</li>
            </ul>
          </div>
          <AnimeGirl className="music-hero__art" />
          <span className="music-petal music-petal--1" aria-hidden="true" />
          <span className="music-petal music-petal--2" aria-hidden="true" />
          <span className="music-petal music-petal--3" aria-hidden="true" />
          <span className="music-petal music-petal--4" aria-hidden="true" />
        </section>

        <section
          className={`mp-card music-player ${isPlaying ? 'is-playing' : ''}`}
          aria-label="正在播放"
          data-status={playback.status}
          data-source={playback.source || 'none'}
          data-testid="music-card"
        >
          <div className="mp-cover" style={{ '--genre-color': genre.color }}>
            {displayTrack.artwork ? (
              <TrackCover track={displayTrack} className="mp-cover__art" />
            ) : (
              <span className="mp-cover__placeholder" aria-hidden="true">
                <Music2 size={58} />
              </span>
            )}
            <span className="mp-cover__glow" aria-hidden="true" />
            <span className={`mp-cover__disc ${isPlaying ? 'is-spinning' : ''}`} aria-hidden="true">
              <Disc3 size={42} />
            </span>
            <span className="mp-cover__genre">
              {getMusicTag(displayTags[0])?.label || genre.label}
            </span>
          </div>

          <div className="mp-now">
            <div className="mp-now__top">
              <div className="mp-now__text">
                <p className="mp-kicker">NOW PLAYING · 正在播放</p>
                <h2 className="mp-title" data-testid="music-title">《{displayTrack.title}》</h2>
                <p className="mp-artist">
                  {displayTrack.artist} · {MUSIC_SOURCES[displayTrack.source]?.label || '次元曲库'}
                </p>
                <div className="mp-meta" aria-label="歌曲标签">
                  {displayTags.map((tagId) => {
                    const tag = getMusicTag(tagId);
                    return tag ? (
                      <span
                        key={tagId}
                        className="music-tag"
                        style={{ '--tag-color': tag.color }}
                      >
                        {tag.emoji} {tag.label}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
              <div className="mp-now__side">
                <span className={`mp-source ${isPlaying ? 'is-playing' : ''}`}>
                  {isPlaying ? (
                    <span className="mp-eq" aria-hidden="true"><i /><i /><i /><i /></span>
                  ) : null}
                  {statusLabel}
                </span>
                <button
                  type="button"
                  className={`mp-fav ${displayFavorite ? 'is-active' : ''}`}
                  onClick={() => toggleFavorite(displayTrack)}
                  aria-label={
                    displayFavorite ? `取消收藏《${displayTrack.title}》` : `收藏《${displayTrack.title}》`
                  }
                  aria-pressed={displayFavorite}
                >
                  <Heart size={18} fill={displayFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
              </div>
            </div>

            {playback.message ? <p className="mp-message">{playback.message}</p> : null}

            <div className="mp-progress">
              <input
                id="music-progress"
                className="mp-progress__range"
                type="range"
                min="0"
                max={progressMax}
                step="0.1"
                value={progressValue}
                onChange={handleSeek}
                disabled={playback.source !== 'online'}
                aria-label="播放进度"
              />
              <div className="mp-progress__time">
                <span>{formatMusicTime(progress.current)}</span>
                <span>{formatMusicTime(progress.duration)}</span>
              </div>
            </div>

            <div className="mp-controls">
              <button type="button" className="mp-btn" onClick={playPrev} aria-label="上一首">
                <SkipBack size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="mp-play"
                onClick={togglePlay}
                aria-label={
                  playback.status === 'loading' ? '加载中' : isPlaying ? '暂停' : '播放'
                }
                data-testid="music-play"
              >
                {playback.status === 'loading' ? (
                  <LoaderCircle size={26} className="spin" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause size={26} aria-hidden="true" />
                ) : (
                  <Play size={26} aria-hidden="true" />
                )}
              </button>
              <button type="button" className="mp-btn" onClick={playNext} aria-label="下一首">
                <SkipForward size={20} aria-hidden="true" />
              </button>
              <div className="mp-volume">
                <button
                  type="button"
                  className="mp-btn mp-btn--small"
                  onClick={toggleMute}
                  aria-label={volume > 0 ? '静音' : '取消静音'}
                >
                  {volume > 0 ? (
                    <Volume2 size={17} aria-hidden="true" />
                  ) : (
                    <VolumeX size={17} aria-hidden="true" />
                  )}
                </button>
                <input
                  id="music-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(event) => applyVolume(event.target.value)}
                  aria-label="音量"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="music-stage">
          <div className="music-tabs" role="tablist" aria-label="音乐分区">
            {TAB_DEFS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const count =
                tab.id === 'favorites'
                  ? favorites.length
                  : tab.id === 'top'
                    ? top.tracks.length
                    : 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`music-tab-${tab.id}`}
                  aria-selected={active}
                  aria-controls={`music-panel-${tab.id}`}
                  className={`music-tab ${active ? 'is-active' : ''}`}
                  data-tab={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{tab.label}</span>
                  {count ? <em className="music-tab__count">{count}</em> : null}
                </button>
              );
            })}
          </div>

          <section className="music-search" aria-label="搜索歌曲">
            <form className="music-search__form" onSubmit={handleSearchSubmit}>
              <label className="sr-only" htmlFor="music-search-input">
                搜索歌曲或歌手
              </label>
              <Search size={16} className="music-search__icon" aria-hidden="true" />
              <input
                id="music-search-input"
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="搜歌名、歌手或标签"
                maxLength={40}
                autoComplete="off"
              />
              <button
                type="submit"
                className="music-search__btn"
                disabled={searching || !searchQuery.trim()}
              >
                {searching ? (
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                ) : (
                  <Search size={15} aria-hidden="true" />
                )}
                搜索
              </button>
            </form>
            <div className="music-quick" aria-label="快捷搜索">
              {QUICK_SEARCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="music-quick__chip"
                  onClick={() => runSearch(item)}
                  disabled={searching}
                >
                  {item}
                </button>
              ))}
            </div>
            <form className="music-ai" onSubmit={runAiPick} aria-label="AI 点歌">
              <span className="music-ai__badge">
                <Sparkles size={12} aria-hidden="true" /> AI 点歌
              </span>
              <label className="sr-only" htmlFor="music-ai-input">
                说说心情让 AI 点歌
              </label>
              <input
                id="music-ai-input"
                type="text"
                value={aiMood}
                onChange={(event) => setAiMood(event.target.value)}
                placeholder="说说现在的心情，让 AI 帮你点歌"
                maxLength={40}
                autoComplete="off"
                disabled={aiDj.status === 'loading'}
              />
              <button
                type="submit"
                className="music-ai__btn"
                disabled={aiDj.status === 'loading'}
                aria-label="AI 点歌"
              >
                {aiDj.status === 'loading' ? (
                  <LoaderCircle size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={14} aria-hidden="true" />
                )}
                点歌
              </button>
              {aiDj.status === 'ready' || aiDj.status === 'error' ? (
                <p
                  className={`music-ai__status music-ai__status--${aiDj.status}`}
                  role={aiDj.status === 'error' ? 'alert' : 'status'}
                >
                  {aiDj.message} ·{' '}
                  <a href={OMNIROUTE_GITHUB_URL} target="_blank" rel="noopener noreferrer">
                    查看 OmniRoute 安装说明
                  </a>
                </p>
              ) : null}
            </form>
          </section>

          {activeTab === 'recommend' && searching ? (
            <p className="music-panel__state" role="status">
              <LoaderCircle size={15} className="spin" aria-hidden="true" /> 正在搜索「{searchState.query}」…
            </p>
          ) : null}

          {activeTab === 'recommend' && searchActive ? (
            <section className="music-panel music-search-result" aria-label="搜索结果">
              <div className="music-panel__head">
                <div>
                  <h3>
                    <Search size={16} aria-hidden="true" />{' '}
                    {searchState.aiPick ? 'AI 点歌' : '搜索'}「{searchState.query}」
                  </h3>
                  <p className="music-panel__sub">找到 {searchState.tracks.length} 首歌曲</p>
                </div>
                <button type="button" className="music-link-btn" onClick={clearSearch}>
                  清除搜索
                </button>
              </div>
              <SongList
                tracks={searchState.tracks}
                list={searchState.tracks}
                currentId={currentTrack?.id || ''}
                playing={isPlaying}
                favorites={favorites}
                onPlay={handleRowPlay}
                onFavorite={toggleFavorite}
                showSource
              />
            </section>
          ) : null}

          {activeTab === 'recommend' &&
          !searching &&
          !searchActive &&
          searchState.status !== 'idle' &&
          searchState.error ? (
            <section className="music-panel music-search-result" aria-label="搜索结果">
              <div className="music-panel__head">
                <div>
                  <h3><Search size={16} aria-hidden="true" /> 搜索「{searchState.query}」</h3>
                  <p className="music-panel__sub">{searchState.error}</p>
                </div>
                <button type="button" className="music-link-btn" onClick={clearSearch}>
                  返回推荐
                </button>
              </div>
            </section>
          ) : null}

          {activeTab === 'recommend' &&
          !searching &&
          !searchActive &&
          !searchState.error ? (
            <section
              id="music-panel-recommend"
              role="tabpanel"
              aria-labelledby="music-tab-recommend"
              className="music-panel"
              data-testid="music-panel-recommend"
            >
              <div className="music-panel__head">
                <div>
                  <h3><Sparkles size={16} aria-hidden="true" /> 猜你喜欢</h3>
                  <p className="music-panel__sub">
                    {recommend.basedOn ? `根据最近在听《${recommend.basedOn}》` : '根据近期聆听标签'}
                    {recommend.tags.length
                      ? ` · ${recommend.tags
                          .map((id) => `#${getMusicTag(id)?.label || id}`)
                          .join(' ')}`
                      : ''}
                    {recommend.fromSnapshot ? ' · 每周快照' : ''}
                  </p>
                  <p className="music-panel__hint">
                    {history.length
                      ? `最近听过：${history
                          .slice(0, 3)
                          .map((track) => track.title)
                          .join('、')}，为你推送同样标签的相似旋律`
                      : '播放几首歌后，这里会自动按你听过的歌曲标签推送相似音乐'}
                  </p>
                </div>
                <button
                  type="button"
                  className="music-refresh"
                  onClick={() => setRecNonce((value) => value + 1)}
                  disabled={recommendLoading}
                  aria-label="换一批推荐"
                >
                  <RefreshCw size={14} className={recommendLoading ? 'spin' : ''} aria-hidden="true" />
                  换一批
                </button>
              </div>

              {recommend.status === 'loading' && !recommend.tracks.length ? (
                <div className="music-skeleton" aria-label="正在加载推荐">
                  <span /><span /><span /><span />
                </div>
              ) : null}

              {recommend.status === 'error' && !recommend.tracks.length ? (
                <div className="music-panel__empty">
                  <p>{recommend.error || '推荐暂时走丢了，稍后再试试～'}</p>
                  <button
                    type="button"
                    className="music-link-btn"
                    onClick={() => setRecNonce((value) => value + 1)}
                  >
                    重新加载
                  </button>
                </div>
              ) : null}

              {recommend.tracks.length ? (
                <SongList
                  tracks={recommend.tracks}
                  list={recommend.tracks}
                  currentId={currentTrack?.id || ''}
                  playing={isPlaying}
                  favorites={favorites}
                  onPlay={handleRowPlay}
                  onFavorite={toggleFavorite}
                  showSource
                />
              ) : recommend.status === 'ready' ? (
                <p className="music-panel__empty">暂时没有新的推荐，去 TOP 榜单看看吧～</p>
              ) : null}
            </section>
          ) : null}

          {activeTab === 'top' ? (
            <section
              id="music-panel-top"
              role="tabpanel"
              aria-labelledby="music-tab-top"
              className="music-panel"
              data-testid="music-panel-top"
            >
              <div className="music-panel__head">
                <div>
                  <h3><Trophy size={16} aria-hidden="true" /> TOP 热歌榜</h3>
                  <p className="music-panel__sub">
                    {topSources.length ? `聚合 ${topSources.join(' × ')} 热门音乐排行` : '根据接口热门音乐排行'}
                    {topTotal ? ` · 最多展示前 ${TOP_CHART_LIMIT} 名，下滑加载更多` : ''}
                    {top.fromSnapshot ? ' · 每周自动更新快照' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="music-refresh"
                  onClick={() => setTopNonce((value) => value + 1)}
                  disabled={topLoading}
                  aria-label="刷新排行榜"
                >
                  <RefreshCw size={14} className={topLoading ? 'spin' : ''} aria-hidden="true" />
                  刷新
                </button>
              </div>
              {topLoading && !top.tracks.length ? (
                <div className="music-skeleton" aria-label="正在加载排行榜">
                  <span /><span /><span /><span />
                </div>
              ) : null}
              {top.status === 'error' && !top.tracks.length ? (
                <div className="music-panel__empty">
                  <p>{top.error || '热门榜单暂时没有连上，稍后再试试～'}</p>
                  <button
                    type="button"
                    className="music-link-btn"
                    onClick={() => setTopNonce((value) => value + 1)}
                  >
                    重新加载
                  </button>
                </div>
              ) : null}
              {top.tracks.length ? (
                <>
                  <SongList
                    tracks={visibleTopTracks}
                    list={top.tracks.slice(0, TOP_CHART_LIMIT)}
                    currentId={currentTrack?.id || ''}
                    playing={isPlaying}
                    favorites={favorites}
                    onPlay={handleRowPlay}
                    onFavorite={toggleFavorite}
                    ranked
                    showSource
                  />
                  <div className="music-top-more" ref={topSentinelRef} data-testid="music-top-more">
                    {topMoreLoading ? (
                      <span className="music-top-more__loading">
                        <LoaderCircle size={14} className="spin" aria-hidden="true" />
                        正在加载更多…
                      </span>
                    ) : topHasMore ? (
                      <button
                        type="button"
                        className="music-top-more__btn"
                        data-testid="music-top-more-btn"
                        onClick={() => loadMoreTop()}
                      >
                        {topMoreError
                          ? `${topMoreError}，点击重试`
                          : `下滑或点击加载更多（已展示 ${visibleTopCount} 名）`}
                      </button>
                    ) : (
                      <span className="music-top-more__done" data-testid="music-top-more-done">
                        {topTotal >= TOP_CHART_LIMIT
                          ? `已展示全部前 ${TOP_CHART_LIMIT} 名`
                          : `已展示全部 ${topTotal} 名`}
                      </span>
                    )}
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          {activeTab === 'favorites' ? (
            <section
              id="music-panel-favorites"
              role="tabpanel"
              aria-labelledby="music-tab-favorites"
              className="music-panel"
              data-testid="music-panel-favorites"
            >
              <div className="music-panel__head">
                <div>
                  <h3><Heart size={16} aria-hidden="true" /> 我的收藏</h3>
                  <p className="music-panel__sub">喜欢的歌都装在这里，共 {favorites.length} 首</p>
                </div>
              </div>
              {favorites.length ? (
                <SongList
                  tracks={favorites}
                  list={favorites}
                  currentId={currentTrack?.id || ''}
                  playing={isPlaying}
                  favorites={favorites}
                  onPlay={handleRowPlay}
                  onFavorite={toggleFavorite}
                  showSource
                />
              ) : (
                <div className="music-panel__empty music-fav-empty">
                  <span className="music-fav-empty__icon" aria-hidden="true">
                    <Heart size={26} />
                  </span>
                  <p>还没有收藏的歌曲</p>
                  <span>点歌曲右边的小爱心，把喜欢的歌装进口袋～</span>
                </div>
              )}
            </section>
          ) : null}
        </div>
      </main>
    </div>
  );
}
