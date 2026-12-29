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
import { getEpisodeCount, getEpisodeList } from '../data/catalog';
import { formatTime } from '../lib/progress';
import Poster from './Poster';

const SPEED_STEPS = [1, 1.25, 1.5, 2, 0.75];
const HIDE_DELAY = 3200;
const MAX_LINE_ROUNDS = 2;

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
  allShows = [],
  onClose,
  onSaveProgress,
  onToggleFavorite,
  onPlayShow,
}) {
  const episodes = useMemo(() => getEpisodeList(show), [show]);
  const alternates = useMemo(
    () => (Array.isArray(show.alternates) ? show.alternates : []),
    [show.alternates],
  );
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
  const [lineIndex, setLineIndex] = useState(0);
  const [lineNotice, setLineNotice] = useState('');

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
  const failedLinesRef = useRef(new Set());
  const lineRoundRef = useRef(0);
  const lineOptionsRef = useRef([]);
  const lineIndexRef = useRef(0);
  const videoFailRef = useRef(null);
  const isDemoRef = useRef(false);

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

  // 同一集的可用播放线路：主线路 + 每个备选片源的同集地址
  const lineOptions = useMemo(() => {
    const options = [];
    const primary = episodes[episodeIndex];
    const primarySrc = primary?.src || '';
    if (primarySrc) {
      options.push({
        key: 'main',
        sourceName: show.sourceName || '当前线路',
        src: primarySrc,
        isDemo: Boolean(primary?.isDemo),
      });
    }
    alternates.forEach((alt, altIndex) => {
      const episode = Array.isArray(alt?.episodes) ? alt.episodes[episodeIndex] : null;
      const src = episode?.url || '';
      if (!src) return;
      options.push({
        key: `${alt?.source || 'alt'}-${altIndex}`,
        sourceName: alt?.sourceName || `备用线路 ${altIndex + 1}`,
        src,
        isDemo: false,
      });
    });
    return options;
  }, [alternates, episodeIndex, episodes, show.sourceName]);

  const safeLineIndex = clamp(lineIndex, 0, Math.max(0, lineOptions.length - 1));
  const activeLine = lineOptions[safeLineIndex] || null;
  const sourceUrl = activeLine?.src || '';
  const isDemo = Boolean(activeLine?.isDemo);
  lineOptionsRef.current = lineOptions;
  lineIndexRef.current = safeLineIndex;
  isDemoRef.current = isDemo;

  const activeSourceName = isDemo
    ? '演示片源'
    : safeLineIndex > 0 && activeLine
      ? `${activeLine.sourceName} · 备用线路`
      : activeLine?.sourceName || show.sourceName || '自定义片源';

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

  const resetLineTracking = useCallback(() => {
    failedLinesRef.current = new Set();
    lineRoundRef.current = 0;
    lineIndexRef.current = 0;
    setLineNotice('');
  }, []);

  // 播放失败时不显示错误，自动按顺序切换到下一个备用片源线路
  const failActiveLine = useCallback((failedKey = '') => {
    const options = lineOptionsRef.current;
    if (options.length === 0) {
      setLineNotice('');
      setError('这个片源没有可用的播放地址');
      setSourceLoading(false);
      playingRef.current = false;
      setPlaying(false);
      return;
    }
    const failed = failedLinesRef.current;
    if (failedKey && failed.has(failedKey)) return;
    if (failedKey) failed.add(failedKey);
    const currentIndex = Math.max(
      0,
      options.findIndex((option) => option.key === failedKey),
    );
    let next = -1;
    for (let step = 1; step <= options.length; step += 1) {
      const idx = (currentIndex + step) % options.length;
      if (!failed.has(options[idx].key)) {
        next = idx;
        break;
      }
    }
    if (next === -1) {
      if (lineRoundRef.current < MAX_LINE_ROUNDS - 1) {
        lineRoundRef.current += 1;
        failedLinesRef.current = new Set();
        next = options.length > 1 ? (currentIndex + 1) % options.length : currentIndex;
      } else {
        setLineNotice('');
        setError(
          options.length > 1
            ? '已自动尝试全部备用片源，仍无法播放，请稍后重试'
            : videoErrorMessage(isDemoRef.current),
        );
        setSourceLoading(false);
        playingRef.current = false;
        setPlaying(false);
        return;
      }
    }
    const nextOption = options[next];
    const staying = next === currentIndex;
    pendingSeekRef.current = stateRef.current.time > 1 ? stateRef.current.time : 0;
    setError('');
    setSourceLoading(true);
    setLineNotice(
      staying
        ? `正在重新连接 ${nextOption.sourceName}…`
        : `当前片源加载失败，正在自动切换为 ${nextOption.sourceName}…`,
    );
    lineIndexRef.current = next;
    setLineIndex(next);
    if (staying) setReloadToken((value) => value + 1);
  }, []);

  // 切换集数或重试时加载视频源（mp4 直链 / m3u8 via hls.js）
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    let disposed = false;
    let handledFailure = false;
    let hlsInstance = null;
    const fail = () => {
      if (disposed || handledFailure) return;
      handledFailure = true;
      failActiveLine(activeLine?.key || '');
    };
    videoFailRef.current = fail;

    window.clearTimeout(nextTimerRef.current);
    setError('');
    setEnded(false);
    setSourceLoading(true);
    setBuffered(0);
    setCurrentTime(pendingSeekRef.current > 0 ? pendingSeekRef.current : 0);
    setDuration(0);
    durationRef.current = 0;
    stateRef.current.duration = 0;
    setControlsVisible(true);
    shouldPlayRef.current = true;
    playingRef.current = false;
    setPlaying(false);

    if (!sourceUrl) {
      fail();
      return () => {
        disposed = true;
        if (videoFailRef.current === fail) videoFailRef.current = null;
      };
    }

    // 重置媒体元素，避免上一条线路的错误/缓冲影响新线路
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch {
      // 忽略重置异常
    }

    if (isHlsUrl(sourceUrl) && video.canPlayType('application/vnd.apple.mpegurl') === '') {
      import('hls.js')
        .then(({ default: Hls }) => {
          if (disposed) return;
          if (!Hls.isSupported()) {
            fail();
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
            fail();
          });
        })
        .catch(() => {
          if (disposed) return;
          fail();
        });
    } else {
      video.src = sourceUrl;
      video.load();
    }

    return () => {
      disposed = true;
      if (videoFailRef.current === fail) videoFailRef.current = null;
      if (hlsInstance) hlsInstance.destroy();
      if (hlsRef.current === hlsInstance) hlsRef.current = null;
    };
  }, [activeLine, episodeIndex, failActiveLine, isDemo, reloadToken, safeLineIndex, sourceUrl]);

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
            resetLineTracking();
            setError('');
            setLineIndex(0);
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
      resetLineTracking();
      setError('');
      setLineIndex(0);
      setEpisodeIndex(next);
      setEnded(false);
      setCurrentTime(targetTime);
      setDuration(0);
      setControlsVisible(true);
    },
    [ended, error, playVideo, resetLineTracking, saveNow],
  );

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (error) {
      pendingSeekRef.current = stateRef.current.time > 1 ? stateRef.current.time : 0;
      resetLineTracking();
      setError('');
      setLineIndex(0);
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
  }, [ended, error, playVideo, replayCurrent, resetLineTracking, wakeControls]);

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
    failedLinesRef.current = new Set();
    lineRoundRef.current = 0;
    setLineNotice('');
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
    const fail = videoFailRef.current;
    if (typeof fail === 'function') {
      fail();
      return;
    }
    failActiveLine(activeLine?.key || '');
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

  const relatedShows = useMemo(() => {
    if (!Array.isArray(allShows) || allShows.length === 0) return [];
    const ownTags = new Set(Array.isArray(show.tags) ? show.tags : []);
    const ownMoods = new Set(Array.isArray(show.moods) ? show.moods : []);
    const seen = new Set([show.id]);
    const scored = [];
    const sameRegion = [];
    allShows.forEach((item) => {
      if (!item || typeof item !== 'object' || !item.id || seen.has(item.id)) return;
      seen.add(item.id);
      const sharedTags = (Array.isArray(item.tags) ? item.tags : []).filter((tag) =>
        ownTags.has(tag),
      ).length;
      const sharedMoods = (Array.isArray(item.moods) ? item.moods : []).filter((mood) =>
        ownMoods.has(mood),
      ).length;
      const regionMatch = Boolean(item.region && item.region === show.region);
      const score = sharedMoods * 3 + sharedTags * 2 + (regionMatch ? 1 : 0);
      const entry = { item, score };
      if (sharedMoods > 0 || sharedTags > 0) scored.push(entry);
      else if (regionMatch) sameRegion.push(entry);
    });
    const byScore = (a, b) =>
      b.score - a.score || (Number(b.item.year) || 0) - (Number(a.item.year) || 0);
    scored.sort(byScore);
    sameRegion.sort(byScore);
    const picked = scored.slice(0, 8).map((entry) => entry.item);
    if (picked.length < 6) {
      for (const entry of sameRegion) {
        if (picked.length >= 6) break;
        picked.push(entry.item);
      }
    }
    if (picked.length < 6) {
      for (const item of allShows) {
        if (picked.length >= 6) break;
        if (item && item.id !== show.id && !picked.includes(item)) picked.push(item);
      }
    }
    return picked.slice(0, 8);
  }, [allShows, show]);

  const relatedSubtitle = show.moods?.length
    ? `与《${show.title}》同属「${show.moods.slice(0, 2).join(' / ')}」题材`
    : `和《${show.title}》口味相近的剧集`;

  const handleRelatedPlay = (item) => {
    if (!item) return;
    if (typeof onPlayShow === 'function') {
      onPlayShow(item, { episode: 0, startAt: 0 });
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
              第 {episodeIndex + 1} 集 / 全 {episodes.length} 集 · {activeSourceName}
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
            <div className="video-loader" role="status" aria-label={lineNotice || '视频加载中'}>
              <LoaderCircle size={30} className="spin" />
              {lineNotice ? <span className="video-line-note">{lineNotice}</span> : null}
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
                    <span className="video-source-tag">
                      {isDemo
                        ? '演示片源'
                        : `${activeLine?.sourceName || show.sourceName || '我的片源'}${
                            safeLineIndex > 0 ? ' · 备用' : ''
                          }`}
                    </span>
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
                    resetLineTracking();
                    setError('');
                    setLineIndex(0);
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

          {relatedShows.length > 0 ? (
            <section className="player-related" aria-label="相关题材的视频">
              <div className="player-section-head">
                <div>
                  <h3>相关题材的视频</h3>
                  <p>{relatedSubtitle}</p>
                </div>
                <span className="player-ep-badge">同题材</span>
              </div>
              <div className="rail-scroll related-rail" role="group" aria-label="相关题材视频列表">
                {relatedShows.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="show-card show-card--rail related-card"
                    onClick={() => handleRelatedPlay(item)}
                    aria-label={`播放相关剧集《${item.title}》`}
                    data-related-id={item.id}
                  >
                    <div className="show-card__poster">
                      <Poster show={item} />
                      <span className="related-card__tag">{item.regionLabel || '相关'}</span>
                    </div>
                    <div className="show-card__info">
                      <span className="show-card__title">{item.title}</span>
                      <span className="show-card__meta">
                        {item.moods?.[0] || item.regionLabel} · 全{getEpisodeCount(item)}集
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <div className="player-tip">
            <Info size={14} strokeWidth={2.1} />
            <span>
              {isDemo
                ? '演示片源为公开示例短片，不同集数会自动切换片段来模拟播放。'
                : alternates.length > 0
                  ? `播放失败会自动切换备用片源（已接入 ${alternates.length} 条备用线路），无需手动操作。`
                  : '若视频无法播放，会自动重试当前片源，请稍候。'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
