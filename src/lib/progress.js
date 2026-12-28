import { getResumeInfo } from '../data/catalog';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRemaining(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  if (total < 60) return `${total} 秒`;
  const mins = Math.round(total / 60);
  if (mins < 60) return `${mins} 分钟`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest ? `${hours} 小时 ${rest} 分钟` : `${hours} 小时`;
}

export function updateProgress(progress, showId, entry) {
  const previous = progress?.[showId];
  if (previous && previous.updatedAt && entry.updatedAt && entry.updatedAt < previous.updatedAt) {
    return progress;
  }
  return {
    ...(progress ?? {}),
    [showId]: {
      episode: Math.max(0, Number(entry.episode) || 0),
      time: Math.max(0, Number(entry.time) || 0),
      duration: Math.max(0, Number(entry.duration) || 0),
      updatedAt: Number(entry.updatedAt) || Date.now(),
    },
  };
}

export function buildContinueList(progress, showMap, limit = 6) {
  if (!progress || typeof progress !== 'object') return [];
  return Object.entries(progress)
    .map(([showId, entry]) => {
      const show = showMap.get(showId);
      if (!show || !entry) return null;
      const info = getResumeInfo(show, progress);
      const time = Number(entry.time) || 0;
      const duration = Number(entry.duration) || 0;
      if (info.finished) return null;
      if (time < 2) return null;
      return {
        show,
        episode: info.episode,
        startAt: info.startAt,
        time,
        duration,
        updatedAt: Number(entry.updatedAt) || 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit);
}
