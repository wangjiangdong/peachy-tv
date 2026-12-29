import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Heart,
  Info,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getBackdrop } from '../data/art';
import { getEpisodeList } from '../data/catalog';
import { formatTime } from '../lib/progress';

const SPEED_STEPS = [1, 1.25, 1.5, 2, 0.75];
const HIDE_DELAY = 3200;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatRate(rate) {
  return `${String(Number(rate.toFixed(2)))}x`;
}

function isHlsUrl(url) {
  return /\.m3u8(\?|#|$)/i.test(String(url || ''));
}

function videoErrorMessage(isDemo) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (offline) return '当前没有网络连接，请联网后重试';
  return isDemo
    ? '演示片源加载失败，请检查网络后重试'
    : '片源加载失败，请检查地址是否有效、允许跨域，或稍后重试';
}

export default function Player({
  show,
  initialEpisode = 0,
  startAt = 0,
  autoplayNext = true,
  isFavorite = false,
  onClose,
  onSaveProgress,
  onToggleFavorite,
}) {
  const episodes = useMemo(() => getEpisodeList(show), [show]);
  const safeInitial = clamp(Number(initialEpisode) || 0, 0, Math.max(0, episodes.length - 1));
  const initialTime = Math.max(0, Number(startAt) || 0);

  const [episodeIndex, setEpisodeIndex] = useState(safeInitial);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ended, setEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialTime);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const videoRef = useRef(null);
  const wrapRef = useRef(null);
  const hlsRef = useRef(null);
  const hideTimerRef = useRef(null);
  const nextTimerRef = useRef(null);
  const pendingSeekRef = useRef(initialTime);
  const shouldPlayRef = useRef(true);
  const playingRef = useRef(false);
  const loadingRef = useRef(true);
  const durationRef = useRef(0);
  const rateRef = useRef(1);
  const episodeRefs = useRef({});
  const saveCallbackRef = useRef(onSaveProgress);
  const autoplayRef = useRef(autoplayNext);
  const episodesRef = useRef(episodes);
  const actionsRef = useRef({});

  // 记录最新播放状态，组件卸载时也能可靠保存进度
  const stateRef = useRef({
    episode: safeInitial,
    time: initialTime,
    duration: 0,
    savedAt: 0,
  });

  saveCallbackRef.current = onSaveProgress;
  autoplayRef.current = autoplayNext;
  episodesRef.current = episodes;
  rateRef.current = rate;

  const currentEpisode = episodes[episodeIndex];
  const sourceUrl = currentEpisode?.src || '';
  const isDemo = Boolean(currentEpisode?.isDemo);

  const saveNow = useCallback(
    (force = true) => {
      const snapshot = stateRef.current;
      if (!(snapshot.duration > 0) && !(snapshot.time > 0)) return;
      if (!force && Date.now() - snapshot.savedAt < 3500) return;
      snapshot.savedAt = Date.now();
      saveCallbackRef.current?.(show.id, {
        episode: snapshot.episode,
        time: snapshot.time,
        duration: snapshot.duration,
        updatedAt: Date.now(),
      });
    },
    [show.id],
  );

  useEffect(() => {
    return () => {
      saveNow(true);
      window.clearTimeout(hideTimerRef.current);
      window.clearTimeout(nextTimerRef.current);
    };
  }, [saveNow]);

  useEffect(() => {
    setPipSupported(Boolean(typeof document !== 'undefined' && document.pictureInPictureEnabled));
    const handleFullscreen = () => {
      const active = Boolean(wrapRef.current && document.fullscreenElement === wrapRef.current);
      setIsFullscreen(active);
      setControlsVisible(true);
    };
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => document.removeEventListener('fullscreenchange', handleFullscreen);
  }, []);

  const clearHideTimer = useCallback(() => {
    window.clearTimeout(hideTimerRef.current);
  }, []);

  const wakeControls = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(hideTimerRef.current);
    if (playingRef.current && loadingRef.current === false) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, HIDE_DELAY);
    }
  }, []);

  const holdControls = useCallback(() => {
    window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
  }, []);

  const playVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    shouldPlayRef.current = true;
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        shouldPlayRef.current = false;
        playingRef.current = false;
        loadingRef.current = false;
        setPlaying(false);
        setLoading(false);
        setControlsVisible(true);
      });
    }
  }, []);

  const setSourceLoading = (value) => {
    loadingRef.current = value;
    setLoading(value);
  };

  // 切换集数或重试时加载视频源（mp4 直链 / m3u8 via hls.js）
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    let disposed = false;
    let hlsInstance = null;

    window.clearTimeout(nextTimerRef.current);
    setError('');
    setEnded(false);
    setSourceLoading(true);
    setBuffered(0);
    setCurrentTime(pendingSeekRef.current > 0 ? pendingSeekRef.current : 0);
    setDuration(0);
    setControlsVisible(true);
    shouldPlayRef.current = true;
    playingRef.current = false;
    setPlaying(false);

    if (!sourceUrl) {
      setError('这个片源没有可用的播放地址');
      setSourceLoading(false);
      return undefined;
    }

    if (isHlsUrl(sourceUrl) && video.canPlayType('application/vnd.apple.mpegurl') === '') {
      import('hls.js')
        .then(({ default: Hls }) => {
          if (disposed) return;
          if (!Hls.isSupported()) {
            setError('当前浏览器不支持 HLS 播放');
            setSourceLoading(false);
            return;
          }
          hlsInstance = new Hls({ enableWorker: true, maxBufferLength: 24 });
          hlsRef.current = hlsInstance;
          let recovered = false;
          hlsInstance.loadSource(sourceUrl);
          hlsInstance.attachMedia(video);
          hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
            if (disposed || !data?.fatal) return;
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
              recovered = true;
              hlsInstance.recoverMediaError();
              return;
            }
            setError(videoErrorMessage(isDemo));
            setSourceLoading(false);
            playingRef.current = false;
            setPlaying(false);
          });
        })
        .catch(() => {
          if (disposed) return;
          setError('播放器组件加载失败，请检查网络后重试');
          setSourceLoading(false);
        });
    } else {
      video.src = sourceUrl;
      video.load();
    }

    return () => {
      disposed = true;
      if (hlsInstance) hlsInstance.destroy();
      if (hlsRef.current === hlsInstance) hlsRef.current = null;
    };
  }, [episodeIndex, reloadToken, sourceUrl, isDemo]);

  const replayCurrent = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setEnded(false);
    stateRef.current.time = 0;
    setCurrentTime(0);
    try {
      video.currentTime = 0;
    } catch {
      // 忽略尚未就绪时的跳转异常
    }
    playVideo();
  }, [playVideo]);

  const selectEpisode = useCallback(
    (index, { at = 0 } = {}) => {
      const list = episodesRef.current;
      const next = clamp(Number(index) || 0, 0, Math.max(0, list.length - 1));
      const targetTime = Math.max(0, Number(at) || 0);
      const video = videoRef.current;

      if (next === stateRef.current.episode) {
        if (ended || error) {
          if (error) {
            pendingSeekRef.current = at > 1 ? at : stateRef.current.time;
            setReloadToken((value) => value + 1);
          } else {
            setEnded(false);
            stateRef.current.time = targetTime;
            setCurrentTime(targetTime);
            if (video) {
              try {
                video.currentTime = targetTime;
              } catch {
                // 忽略
              }
            }
            playVideo();
          }
        } else {
          stateRef.current.time = targetTime;
          setCurrentTime(targetTime);
          if (video) {
            try {
              video.currentTime = targetTime;
            } catch {
              // 忽略
            }
          }
          playVideo();
        }
        return;
      }

      saveNow(true);
      window.clearTimeout(nextTimerRef.current);
      stateRef.current = { episode: next, time: targetTime, duration: 0, savedAt: 0 };
      pendingSeekRef.current = targetTime;
      setEpisodeIndex(next);
      setEnded(false);
      setCurrentTime(targetTime);
      setDuration(0);
      setControlsVisible(true);
    },
    [ended, error, playVideo, saveNow],
  );

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (error) {
      pendingSeekRef.current = stateRef.current.time > 1 ? stateRef.current.time : 0;
      setReloadToken((value) => value + 1);
      return;
    }
    if (ended) {
      replayCurrent();
      return;
    }
    if (video.paused) {
      playVideo();
    } else {
      shouldPlayRef.current = false;
      video.pause();
    }
    wakeControls();
  }, [ended, error, playVideo, replayCurrent, wakeControls]);

  const skipBy = useCallback((delta) => {
    const video = videoRef.current;
    const total = durationRef.current;
    if (!video || !(total > 0)) return;
    const target = clamp(video.currentTime + delta, 0, Math.max(0, total - 0.15));
    video.currentTime = target;
    stateRef.current.time = target;
    setCurrentTime(target);
    wakeControls();
  }, [wakeControls]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    wakeControls();
  }, [wakeControls]);

  const cycleRate = useCallback(() => {
    const next = SPEED_STEPS[(SPEED_STEPS.indexOf(rateRef.current) + 1) % SPEED_STEPS.length];
    rateRef.current = next;
    setRate(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    wakeControls();
  }, [wakeControls]);

  const toggleFullscreen = useCallback(async () => {
    const wrap = wrapRef.current;
    const video = videoRef.current;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (wrap?.requestFullscreen) {
        await wrap.requestFullscreen();
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      // 部分浏览器会拒绝全屏请求，保持当前状态即可
    }
  }, []);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // 不支持或用户取消时静默处理
    }
  }, []);

  // 键盘快捷键：空格播放/暂停、方向键快进退、M 静音、F 全屏
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  actionsRef.current = {
    togglePlay,
    skipBy,
    toggleMute,
    toggleFullscreen,
    wakeControls,
  };

  useEffect(() => {
    const handleKey = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const actions = actionsRef.current;
      if (event.key === ' ' || event.code === 'Space') {
        if (tag === 'button' || tag === 'a') return;
        event.preventDefault();
        actions.togglePlay();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        actions.skipBy(10);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        actions.skipBy(-10);
      } else if (event.key === 'm' || event.key === 'M') {
        actions.toggleMute();
      } else if (event.key === 'f' || event.key === 'F') {
        actions.toggleFullscreen();
      } else if (event.key === 'Escape') {
        if (!document.fullscreenElement) onCloseRef.current?.();
        return;
      } else {
        return;
      }
      actions.wakeControls();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    const node = episodeRefs.current[episodeIndex];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [episodeIndex]);

  // ----- Video element events -----
  const handleLoadedMetadata = (event) => {
    const video = event.currentTarget;
    const total = Number.isFinite(video.duration) ? video.duration : 0;
    durationRef.current = total;
    stateRef.current.duration = total;
    video.playbackRate = rateRef.current;
    video.defaultPlaybackRate = rateRef.current;
    setDuration(total);

    const target = pendingSeekRef.current;
    pendingSeekRef.current = 0;
    if (target > 0.4) {
      const safeTarget = total > 0 ? Math.min(target, Math.max(0, total - 0.6)) : target;
      try {
        video.currentTime = safeTarget;
        stateRef.current.time = safeTarget;
        setCurrentTime(safeTarget);
      } catch {
        // 忽略
      }
    }
  };

  const handleCanPlay = () => {
    setSourceLoading(false);
    if (shouldPlayRef.current) playVideo();
  };

  const handlePlay = () => {
    playingRef.current = true;
    setPlaying(true);
    if (videoRef.current) {
      videoRef.current.playbackRate = rateRef.current;
    }
  };

  const handlePlaying = () => {
    setSourceLoading(false);
    setError('');
    playingRef.current = true;
    setPlaying(true);
    setControlsVisible(true);
    wakeControls();
  };

  const handlePause = () => {
    playingRef.current = false;
    setPlaying(false);
    // 切换片源时 duration 会被重置为 0，此时不要覆盖“自动播放”意图
    if (stateRef.current.duration > 0) {
      shouldPlayRef.current = false;
    }
    window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    if (stateRef.current.duration > 0) saveNow(true);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const time = video.currentTime || 0;
    stateRef.current.time = time;
    setCurrentTime(time);
    if (Number.isFinite(video.duration) && video.duration > 0) {
      stateRef.current.duration = video.duration;
    }
    saveNow(false);
  };

  const handleProgress = () => {
    const video = videoRef.current;
    if (!video || !video.buffered || video.buffered.length === 0) return;
    const total = video.duration;
    if (!Number.isFinite(total) || total <= 0) return;
    const end = video.buffered.end(video.buffered.length - 1);
    setBuffered(clamp((end / total) * 100, 0, 100));
  };

  const handleEnded = () => {
    const video = videoRef.current;
    playingRef.current = false;
    setPlaying(false);
    shouldPlayRef.current = false;
    window.clearTimeout(hideTimerRef.current);
    if (video) {
      stateRef.current.time = Number.isFinite(video.duration) ? video.duration : video.currentTime;
      stateRef.current.duration = Number.isFinite(video.duration) ? video.duration : stateRef.current.duration;
      setCurrentTime(stateRef.current.time);
    }
    saveNow(true);

    const hasNext = stateRef.current.episode < episodesRef.current.length - 1;
    if (autoplayRef.current && hasNext) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = window.setTimeout(() => {
        selectEpisode(stateRef.current.episode + 1, { at: 0 });
      }, 650);
      return;
    }
    setEnded(true);
    setControlsVisible(true);
  };

  const handleVideoError = () => {
    if (!sourceUrl) return;
    setError(videoErrorMessage(isDemo));
    setSourceLoading(false);
    playingRef.current = false;
    setPlaying(false);
  };

  const handleSeekChange = (event) => {
    const value = Number(event.target.value) || 0;
    const total = durationRef.current;
    const target = total > 0 ? clamp(value, 0, total) : Math.max(0, value);
    const video = videoRef.current;
    if (video) {
      try {
        video.currentTime = target;
      } catch {
        // 忽略
      }
    }
    if (ended && total > 0 && target < total - 0.2) {
      setEnded(false);
      shouldPlayRef.current = true;
      playVideo();
    }
    stateRef.current.time = target;
    setCurrentTime(target);
    wakeControls();
  };

  const handleVideoClick = () => {
    if (error || ended) return;
    if (!controlsVisible) {
      wakeControls();
      return;
    }
    if (playingRef.current && !loadingRef.current) {
      window.clearTimeout(hideTimerRef.current);
      setControlsVisible(false);
    } else {
      wakeControls();
    }
  };

  const progressPercent =
    duration > 0 ? clamp((currentTime / duration) * 100, 0, 100) : 0;
  const hasNext = episodeIndex < episodes.length - 1;
  const showEndedOverlay = ended && !error;

  return (
    <div className="player-overlay" role="dialog" aria-modal="true" aria-label={`${show.title} 视频播放器`}>
      <div className="player-shell">
        <header className="player-topbar">
          <button type="button" className="icon-btn icon-btn--soft" onClick={onClose} aria-label="返回详情">
            <ChevronLeft size={20} strokeWidth={2.3} />
          </button>
          <div className="player-topbar__title">
            <h1>{show.title}</h1>
            <p>
              第 {episodeIndex + 1} 集 / 全 {episodes.length} 集 · {isDemo ? '演示片源' : show.sourceName || '自定义片源'}
            </p>
          </div>
          {typeof onToggleFavorite === 'function' ? (
            <button
              type="button"
              className={`icon-btn icon-btn--soft ${isFavorite ? 'is-fav-soft' : ''}`}
              onClick={() => onToggleFavorite(show)}
              aria-label={isFavorite ? '取消追剧' : '追剧'}
            >
              <Heart size={18} strokeWidth={2.1} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          ) : (
            <span className="player-topbar__spacer" />
          )}
        </header>

        <div
          className={`video-wrap ${controlsVisible ? 'show-controls' : ''}`}
          ref={wrapRef}
          onPointerMove={() => {
            // 仅当控制栏已显示时重置隐藏计时，避免鼠标移动/按下与点击相互抵消
            if (controlsVisible) wakeControls();
          }}
        >
          <video
            ref={videoRef}
            className="video-el"
            playsInline
            preload="metadata"
            poster={show.remotePoster || getBackdrop(show)}
            onClick={handleVideoClick}
            onLoadedMetadata={handleLoadedMetadata}
            onDurationChange={(event) => {
              const total = Number.isFinite(event.currentTarget.duration)
                ? event.currentTarget.duration
                : 0;
              durationRef.current = total;
              stateRef.current.duration = total;
              setDuration(total);
            }}
            onCanPlay={handleCanPlay}
            onPlay={handlePlay}
            onPlaying={handlePlaying}
            onPause={handlePause}
            onWaiting={() => setSourceLoading(true)}
            onTimeUpdate={handleTimeUpdate}
            onProgress={handleProgress}
            onEnded={handleEnded}
            onError={handleVideoError}
          />

          {!error && loading ? (
            <div className="video-loader" role="status" aria-label="视频加载中">
              <LoaderCircle size={30} className="spin" />
            </div>
          ) : null}

          {!error && !ended && !loading ? (
            <div className="video-controls">
              <div className="video-controls__center">
                <button
                  type="button"
                  className="vbtn vbtn--side"
                  onClick={() => skipBy(-10)}
                  aria-label="后退 10 秒"
                >
                  <RotateCcw size={21} strokeWidth={2.2} />
                  <span>10</span>
                </button>
                <button
                  type="button"
                  className="vbtn vbtn--play"
                  onClick={togglePlay}
                  aria-label={playing ? '暂停' : '播放'}
                >
                  {playing ? (
                    <Pause size={26} fill="currentColor" strokeWidth={0} />
                  ) : (
                    <Play size={26} fill="currentColor" strokeWidth={0} />
                  )}
                </button>
                <button
                  type="button"
                  className="vbtn vbtn--side"
                  onClick={() => skipBy(10)}
                  aria-label="快进 10 秒"
                >
                  <RotateCw size={21} strokeWidth={2.2} />
                  <span>10</span>
                </button>
              </div>

              <div className="video-controls__bottom">
                <div className="video-seek">
                  <span className="video-time">{formatTime(currentTime)}</span>
                  <div className="seek-wrap" style={{ '--seek-pct': `${progressPercent}%` }}>
                    <div className="seek-buffer" style={{ width: `${buffered}%` }} />
                    <div className="seek-fill" style={{ width: `${progressPercent}%` }} />
                    <input
                      type="range"
                      min="0"
                      max={duration > 0 ? duration : 0}
                      step="0.1"
                      value={duration > 0 ? Math.min(currentTime, duration) : 0}
                      onChange={handleSeekChange}
                      onPointerDown={holdControls}
                      onPointerUp={wakeControls}
                      onPointerCancel={wakeControls}
                      onTouchEnd={wakeControls}
                      aria-label="播放进度"
                      aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
                    />
                  </div>
                  <span className="video-time">{formatTime(duration)}</span>
                </div>
                <div className="video-buttons">
                  <div className="video-buttons__left">
                    <button
                      type="button"
                      className="vbtn-text"
                      onClick={toggleMute}
                      aria-label={muted ? '取消静音' : '静音'}
                    >
                      {muted ? (
                        <VolumeX size={18} strokeWidth={2.1} />
                      ) : (
                        <Volume2 size={18} strokeWidth={2.1} />
                      )}
                    </button>
                    <span className="video-source-tag">{isDemo ? '演示片源' : show.sourceName || '我的片源'}</span>
                  </div>
                  <div className="video-buttons__right">
                    <button
                      type="button"
                      className="vbtn-text vbtn-rate"
                      onClick={cycleRate}
                      aria-label={`切换播放速度，当前 ${formatRate(rate)}`}
                    >
                      {formatRate(rate)}
                    </button>
                    {pipSupported ? (
                      <button
                        type="button"
                        className="vbtn-text"
                        onClick={togglePip}
                        aria-label="画中画"
                      >
                        <PictureInPicture2 size={18} strokeWidth={2.1} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="vbtn-text"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? '退出全屏' : '全屏'}
                    >
                      {isFullscreen ? (
                        <Minimize size={18} strokeWidth={2.1} />
                      ) : (
                        <Maximize size={18} strokeWidth={2.1} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="video-error" role="alert">
              <span className="video-error__icon" aria-hidden="true">
                <Info size={22} strokeWidth={2} />
              </span>
              <p>{error}</p>
              <div className="video-error__actions">
                <button
                  type="button"
                  className="btn btn--light btn--sm"
                  onClick={() => {
                    pendingSeekRef.current = stateRef.current.time > 1 ? stateRef.current.time : 0;
                    setReloadToken((value) => value + 1);
                  }}
                >
                  <RefreshCw size={14} />
                  重试
                </button>
                {hasNext ? (
                  <button
                    type="button"
                    className="btn btn--glass-dark btn--sm"
                    onClick={() => selectEpisode(episodeIndex + 1, { at: 0 })}
                  >
                    播放下一集
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {showEndedOverlay ? (
            <div className="video-ended" role="status">
              <span className="video-ended__kicker">
                {hasNext ? '本集播放完毕' : '已看完最后一集'}
              </span>
              <p>{hasNext ? '休息一下，接着看下一集吧' : `《${show.title}》全剧终，感谢陪伴`}</p>
              <div className="video-ended__actions">
                <button type="button" className="btn btn--glass-dark btn--sm" onClick={replayCurrent}>
                  <RotateCcw size={14} />
                  重播本集
                </button>
                {hasNext ? (
                  <button
                    type="button"
                    className="btn btn--light btn--sm"
                    onClick={() => selectEpisode(episodeIndex + 1, { at: 0 })}
                  >
                    <Play size={14} fill="currentColor" strokeWidth={0} />
                    下一集
                  </button>
                ) : (
                  <button type="button" className="btn btn--light btn--sm" onClick={onClose}>
                    返回详情
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="player-body">
          <section className="player-info">
            <span className="player-info__kicker">
              {show.subtitle || show.regionLabel} · 正在播放
            </span>
            <h2>{show.title}</h2>
            <p className="player-info__meta">
              {show.regionLabel} · {show.year} · 全 {episodes.length} 集
              {show.moods?.length ? ` · ${show.moods.slice(0, 3).join(' / ')}` : ''}
            </p>
            <p className="player-info__synopsis">{show.synopsis}</p>
          </section>

          <section className="player-episodes" aria-label="选集">
            <div className="player-section-head">
              <div>
                <h3>选集</h3>
                <p>共 {episodes.length} 集 · 左右滑动查看更多</p>
              </div>
              <span className="player-ep-badge">第 {episodeIndex + 1} 集</span>
            </div>
            <div className="rail-scroll episode-rail" role="group" aria-label="剧集列表">
              {episodes.map((episode) => {
                const active = episode.index === episodeIndex;
                return (
                  <button
                    key={episode.index}
                    ref={(node) => {
                      episodeRefs.current[episode.index] = node;
                    }}
                    type="button"
                    className={`episode-pill ${active ? 'is-current' : ''}`}
                    onClick={() => selectEpisode(episode.index, { at: 0 })}
                    aria-label={`播放第 ${episode.index + 1} 集`}
                    aria-current={active ? 'true' : undefined}
                  >
                    <span className="episode-pill__num">
                      {String(episode.index + 1).padStart(2, '0')}
                    </span>
                    <span className="episode-pill__label">{active ? '播放中' : `第${episode.index + 1}集`}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="player-tip">
            <Info size={14} strokeWidth={2.1} />
            <span>
              {isDemo
                ? '演示片源为公开示例短片，不同集数会自动切换片段来模拟播放。'
                : '若视频无法播放，请确认片源地址有效、允许跨域，且为 m3u8 或 mp4 格式。'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
