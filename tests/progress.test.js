import { describe, expect, it } from 'vitest';
import {
  BUILTIN_BY_ID,
  getEpisodeCount,
  getResumeInfo,
} from '../src/data/catalog';
import {
  buildContinueList,
  formatRemaining,
  formatTime,
  updateProgress,
} from '../src/lib/progress';

describe('时间格式化', () => {
  it('播放时间使用 mm:ss 格式', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(65.8)).toBe('01:05');
    expect(formatTime(-3)).toBe('00:00');
    expect(formatTime(3671)).toBe('61:11');
  });

  it('剩余时间自动切换秒、分钟与小时', () => {
    expect(formatRemaining(38)).toBe('38 秒');
    expect(formatRemaining(125)).toBe('2 分钟');
    expect(formatRemaining(3720)).toBe('1 小时 2 分钟');
    expect(formatRemaining(0)).toBe('0 秒');
  });
});

describe('观看进度', () => {
  it('只接受更新的进度写入，避免旧数据覆盖新进度', () => {
    const initial = {};
    const first = updateProgress(initial, 'kr-01', {
      episode: 1,
      time: 30,
      duration: 100,
      updatedAt: 1000,
    });
    expect(first['kr-01']).toMatchObject({ episode: 1, time: 30, duration: 100 });
    const stale = updateProgress(first, 'kr-01', {
      episode: 0,
      time: 5,
      duration: 100,
      updatedAt: 900,
    });
    expect(stale).toBe(first);
    const newer = updateProgress(first, 'kr-01', {
      episode: 2,
      time: 40,
      duration: 100,
      updatedAt: 2000,
    });
    expect(newer['kr-01']).toMatchObject({ episode: 2, time: 40 });
  });

  it('继续观看列表按最近观看排序，并过滤刚开播与已看完的剧集', () => {
    const first = BUILTIN_BY_ID.get('kr-01');
    const second = BUILTIN_BY_ID.get('kr-02');
    const finishedShow = BUILTIN_BY_ID.get('kr-03');
    const showMap = new Map([
      [first.id, first],
      [second.id, second],
      [finishedShow.id, finishedShow],
    ]);

    const progress = {
      [first.id]: { episode: 2, time: 35, duration: 100, updatedAt: 1000 },
      [second.id]: { episode: 0, time: 1, duration: 100, updatedAt: 3000 },
      [finishedShow.id]: {
        episode: getEpisodeCount(finishedShow) - 1,
        time: 100,
        duration: 100,
        updatedAt: 5000,
      },
      'missing-show': { episode: 0, time: 50, duration: 100, updatedAt: 9000 },
    };

    const list = buildContinueList(progress, showMap);
    expect(list.map((item) => item.show.id)).toEqual([first.id]);
    expect(list[0]).toMatchObject({ episode: 2, startAt: 35, time: 35, duration: 100 });
  });

  it('继续观看优先展示最近观看的两部未看完剧集', () => {
    const a = BUILTIN_BY_ID.get('kr-04');
    const b = BUILTIN_BY_ID.get('kr-05');
    const showMap = new Map([
      [a.id, a],
      [b.id, b],
    ]);
    const list = buildContinueList(
      {
        [a.id]: { episode: 0, time: 20, duration: 100, updatedAt: 100 },
        [b.id]: { episode: 1, time: 30, duration: 100, updatedAt: 200 },
      },
      showMap,
    );
    expect(list.map((item) => item.show.id)).toEqual([b.id, a.id]);
  });

  it('根据进度计算续播集数与起播时间', () => {
    const show = BUILTIN_BY_ID.get('kr-01');
    expect(getResumeInfo(show, {})).toEqual({
      episode: 0,
      startAt: 0,
      hasProgress: false,
      finished: false,
    });

    const resumed = getResumeInfo(show, {
      [show.id]: { episode: 3, time: 620, duration: 2700, updatedAt: 1 },
    });
    expect(resumed).toMatchObject({ episode: 3, startAt: 620, hasProgress: true, finished: false });

    const nearStart = getResumeInfo(show, {
      [show.id]: { episode: 2, time: 2, duration: 2700, updatedAt: 1 },
    });
    expect(nearStart).toMatchObject({ episode: 2, startAt: 0, hasProgress: true });

    const lastEpisode = getEpisodeCount(show) - 1;
    const finished = getResumeInfo(show, {
      [show.id]: { episode: lastEpisode, time: 2700, duration: 2700, updatedAt: 1 },
    });
    expect(finished).toMatchObject({ finished: true, startAt: 0, episode: lastEpisode });
  });
});
