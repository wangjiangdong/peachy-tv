import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Disc3,
  ListMusic,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ZwlLogo from '../ZwlLogo';
import { usePersistentState } from '../../hooks/usePersistentState';
import { STORAGE_KEYS } from '../../lib/theme';
import {
  PLAYER_TRACKS,
  QUICK_SEARCHES,
  classifyMusic,
  createSynthPlayer,
  formatMusicTime,
  getGenre,
  searchMusicTracks,
} from '../../lib/music';

function sanitizeMusicSettings(value) {
  const raw = value && typeof value === 'object' ? Number(value.volume) : NaN;
  const volume = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0.75;
  return { volume };
}

export default function MusicPlayer({ onBack }) {
  const [volumeSettings, setVolumeSettings] = usePersistentState(
    STORAGE_KEYS.music,
    { volume: 0.75 },
    sanitizeMusicSettings,
  );
  const [tracks, setTracks] = useState(PLAYER_TRACKS);
  const [currentId, setCurrentId] = useState(PLAYER_TRACKS[0].id);
  const [playback, setPlayback] = useState({
    status: 'idle',
    source: '',
    message: '',
  });
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searched, setSearched] = useState(false);

  const audioRef = useRef(null);
  const synthRef = useRef(null);
  const tokenRef = useRef(0);
  const nextTrackRef = useRef(null);
  const lastVolumeRef = useRef(volumeSettings.volume > 0 ? volumeSettings.volume : 0.75);

  const currentTrack = useMemo(
    () => tracks.find((item) => item.id === currentId) || tracks[0],
    [tracks, currentId],
  );
  const genre = getGenre(currentTrack?.genreId);
  const volume = volumeSettings.volume;
  const isPlaying = playback.status === 'playing';
  const statusLabel =
    playback.status === 'loading'
      ? '正在连接音乐…'
      : playback.status === 'playing'
        ? playback.source === 'online'
          ? '在线试听'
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

  function applyVolume(value) {
    const level = Math.max(0, Math.min(1, Number(value)));
    const safe = Number.isFinite(level) ? level : 0;
    if (safe > 0) lastVolumeRef.current = safe;
    setVolumeSettings({ volume: safe });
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
      lastVolumeRef.current = volume;
      applyVolume(0);
    } else {
      applyVolume(lastVolumeRef.current || 0.75);
    }
  }

  function startLocalMelody(track, token) {
    const synth = createSynthPlayer(track.genreId, { volume });
    if (tokenRef.current !== token) {
      synth?.stop?.();
      return;
    }
    if (!synth) {
      setPlayback({
        status: 'error',
        source: '',
        message: '当前设备不支持音频播放，请换一个浏览器试试～',
      });
      return;
    }
    synthRef.current = synth;
    setProgress({ current: 0, duration: synth.getDuration() });
    setPlayback({
      status: 'playing',
      source: 'local',
      message: '在线试听暂时不可用，已切换为本地旋律',
    });
  }

  function playOnline(previewUrl, token) {
    return new Promise((resolve) => {
      const audio = new Audio(previewUrl);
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

  async function playTrack(rawTrack) {
    const track = rawTrack;
    if (!track) return;
    const token = ++tokenRef.current;
    stopAudio();
    stopSynth();
    setCurrentId(track.id);
    setTracks((prev) =>
      prev.some((item) => item.id === track.id) ? prev : [...prev, track],
    );
    setProgress({ current: 0, duration: 0 });
    setPlayback({ status: 'loading', source: '', message: '正在连接音乐…' });

    let previewUrl = track.previewUrl || '';
    if (!previewUrl && !track.localOnly) {
      try {
        const results = await searchMusicTracks(
          track.query || `${track.title} ${track.artist || ''}`,
          1,
        );
        if (tokenRef.current !== token) return;
        previewUrl = results[0]?.previewUrl || '';
      } catch {
        if (tokenRef.current !== token) return;
      }
    }
    if (tokenRef.current !== token) return;

    if (previewUrl) {
      const result = await playOnline(previewUrl, token);
      if (tokenRef.current !== token) return;
      if (result.ok) {
        setPlayback({ status: 'playing', source: 'online', message: '' });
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

    startLocalMelody(track, token);
  }

  function playNext() {
    if (!tracks.length) return;
    const index = tracks.findIndex((item) => item.id === currentId);
    const next = tracks[(index + 1 + tracks.length) % tracks.length];
    playTrack(next);
  }

  function playPrev() {
    if (!tracks.length) return;
    const index = tracks.findIndex((item) => item.id === currentId);
    const prev = tracks[(index - 1 + tracks.length) % tracks.length];
    playTrack(prev);
  }

  nextTrackRef.current = playNext;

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
    if (currentTrack) playTrack(currentTrack);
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

  async function runSearch(rawQuery) {
    const query = String(rawQuery ?? '').trim().slice(0, 60);
    if (!query) return;
    setSearchQuery(query);
    setSearching(true);
    setSearchError('');
    setSearched(true);
    try {
      const results = await searchMusicTracks(query, 8);
      setSearchResults(results);
      if (!results.length) {
        setSearchError('没有找到带试听的歌曲，换一个关键词试试～');
      }
    } catch {
      const fallbackGenre = classifyMusic(query);
      setSearchResults([
        {
          id: `local-${query}`,
          title: query,
          artist: '本地旋律',
          previewUrl: '',
          artwork: '',
          genreName: fallbackGenre.label,
          genreId: fallbackGenre.id,
          query,
          localOnly: true,
          source: 'local',
        },
      ]);
      setSearchError('网络搜索暂时不可用，已为你准备本地旋律版，点击即可播放～');
    } finally {
      setSearching(false);
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    runSearch(searchQuery);
  }

  const progressMax = progress.duration > 0 ? progress.duration : 1;
  const progressValue = Math.min(progress.current, progressMax);

  return (
    <div className="music-shell">
      <header className="game-topbar">
        <button type="button" className="game-back" onClick={onBack} aria-label="返回入口">
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
        <div className="game-brand">
          <ZwlLogo className="game-brand__logo" decorative />
        </div>
        <span className="music-chip" title="ZWL 音乐播放器">
          <Music2 size={14} aria-hidden="true" />
          <span>音乐</span>
        </span>
      </header>

      <main className="music-main">
        <section className="music-intro" aria-label="音乐播放器说明">
          <p className="record-kicker">ZWL MUSIC PLAYER</p>
          <h1>音乐播放器</h1>
          <p>搜索你想听的歌，在线试听 30 秒片段；没有网络时自动切换成本地旋律。</p>
        </section>

        <section
          className={`mp-card ${isPlaying ? 'is-playing' : ''}`}
          aria-label="正在播放"
          data-status={playback.status}
          data-source={playback.source || 'none'}
          data-testid="music-card"
        >
          <div className="mp-cover" style={{ '--genre-color': genre.color }}>
            {currentTrack?.artwork ? (
              <img
                className="mp-cover__art"
                src={currentTrack.artwork}
                alt=""
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            ) : null}
            <span className="mp-cover__glow" aria-hidden="true" />
            <span className={`mp-cover__disc ${isPlaying ? 'is-spinning' : ''}`}>
              <Disc3 size={44} aria-hidden="true" />
            </span>
            <span className="mp-cover__genre">{genre.label}</span>
          </div>

          <div className="mp-now">
            <div className="mp-now__top">
              <div className="mp-now__text">
                <p className="mp-kicker">NOW PLAYING</p>
                <h2 className="mp-title" data-testid="music-title">
                  《{currentTrack?.title || '未选择歌曲'}》
                </h2>
                <p className="mp-artist">
                  {currentTrack?.artist || '未知歌手'} · {genre.label}
                </p>
              </div>
              <span className={`mp-source ${isPlaying ? 'is-playing' : ''}`}>
                {isPlaying ? <span className="mp-eq" aria-hidden="true"><i /><i /><i /><i /></span> : null}
                {statusLabel}
              </span>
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
                  playback.status === 'loading'
                    ? '加载中'
                    : isPlaying
                      ? '暂停'
                      : '播放'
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
                  {volume > 0 ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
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

        <div className="mp-grid">
          <section className="mp-panel mp-search" aria-label="搜索歌曲">
            <div className="mp-panel__head">
              <h2>
                <Search size={15} aria-hidden="true" /> 搜索歌曲
              </h2>
              <span>iTunes 试听</span>
            </div>
            <form className="mp-search__form" onSubmit={handleSearchSubmit}>
              <label className="sr-only" htmlFor="music-search-input">
                搜索歌曲或歌手
              </label>
              <input
                id="music-search-input"
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="输入歌名或歌手，比如：晴天 周杰伦"
                maxLength={60}
                autoComplete="off"
              />
              <button
                type="submit"
                className="mp-search__btn"
                disabled={searching || !searchQuery.trim()}
              >
                {searching ? (
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                ) : (
                  <Search size={16} aria-hidden="true" />
                )}
                搜索
              </button>
            </form>
            <div className="mp-quick" aria-label="快捷搜索">
              {QUICK_SEARCHES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="mp-quick__chip"
                  onClick={() => runSearch(item)}
                  disabled={searching}
                >
                  {item}
                </button>
              ))}
            </div>
            {searchError ? (
              <p className="mp-search__note" role="status">
                {searchError}
              </p>
            ) : null}
            {searched && searchResults.length > 0 ? (
              <ul className="mp-results" aria-label="搜索结果">
                {searchResults.map((item) => {
                  const active = item.id === currentId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`mp-result ${active ? 'is-active' : ''}`}
                        onClick={() => playTrack(item)}
                        aria-label={`播放搜索结果 ${item.title}`}
                      >
                        <span className="mp-result__icon" aria-hidden="true">
                          {active && isPlaying ? (
                            <span className="mp-eq"><i /><i /><i /></span>
                          ) : (
                            <Play size={14} />
                          )}
                        </span>
                        <span className="mp-result__text">
                          <strong>{item.title}</strong>
                          <em>
                            {item.artist}
                            {item.genreName ? ` · ${item.genreName}` : ''}
                          </em>
                        </span>
                        <span className="mp-result__action">{active ? '播放中' : '播放'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {searched && !searching && searchResults.length === 0 && !searchError ? (
              <p className="mp-empty">没有找到歌曲，换个关键词试试～</p>
            ) : null}
            {!searched ? (
              <p className="mp-empty">
                不知道听什么？点上面的快捷标签，或者从播放列表里挑一首。
              </p>
            ) : null}
          </section>

          <section className="mp-panel mp-playlist" aria-label="播放列表">
            <div className="mp-panel__head">
              <h2>
                <ListMusic size={15} aria-hidden="true" /> 播放列表
              </h2>
              <span>{tracks.length} 首</span>
            </div>
            <ul>
              {tracks.map((track, index) => {
                const trackGenre = getGenre(track.genreId);
                const active = track.id === currentId;
                return (
                  <li key={track.id}>
                    <button
                      type="button"
                      className={`mp-track ${active ? 'is-active' : ''}`}
                      onClick={() => (active ? togglePlay() : playTrack(track))}
                      aria-label={`${active && isPlaying ? '暂停' : '播放'} ${track.title}`}
                      aria-current={active ? 'true' : undefined}
                    >
                      <span className="mp-track__num" aria-hidden="true">
                        {active && isPlaying ? (
                          <span className="mp-eq"><i /><i /><i /></span>
                        ) : (
                          String(index + 1).padStart(2, '0')
                        )}
                      </span>
                      <span className="mp-track__text">
                        <strong>{track.title}</strong>
                        <em>{track.artist}</em>
                      </span>
                      <span
                        className="mp-track__tag"
                        style={{ '--genre-color': trackGenre.color }}
                      >
                        {trackGenre.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
