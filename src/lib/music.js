// ZWL · 音乐播放器：歌曲分类、在线试听搜索与本地旋律合成

export const MUSIC_GENRES = {
  guofeng: { id: 'guofeng', label: '古风', color: '#67C9B7' },
  cute: { id: 'cute', label: '可爱', color: '#FF8FAE' },
  cool: { id: 'cool', label: '潮流', color: '#7C78E8' },
  pop: { id: 'pop', label: '流行', color: '#7FB1FF' },
};

const GUOFENG_RE = /(古风|国风|古典|汉服|旗袍|戏腔|琵琶|古筝|笛子|二胡|古琴|青花瓷|兰亭序|泼墨|红昭愿|芒种|广寒宫|明月|山水|长安|诗词|发如雪|东风破|菊花台|大鱼|知否|琵琶行|清明上河)/i;
const CUTE_RE = /(可爱|甜|萌|儿歌|童谣|小星星|两只老虎|小兔子|糖果|乐园|爱你|学猫叫|洛丽塔|jk|少女|童话|生日|摇篮曲|宝贝|亲亲|宝宝|小幸运|恋爱|布丁|棉花糖)/i;
const COOL_RE = /(潮流|酷|说唱|rap|嘻哈|街舞|摇滚|电子|电音|dj|劲爆|燃|战歌|电竞|节奏|双截棍|disco|野狼|孤勇|本草纲目|霍元甲|rock|hiphop|hip-hop|electronic|dance|beat)/i;

export function classifyMusic(songName, genreName = '') {
  const name = String(songName ?? '');
  const genre = String(genreName ?? '');
  let id = 'pop';
  if (GUOFENG_RE.test(name)) id = 'guofeng';
  else if (CUTE_RE.test(name)) id = 'cute';
  else if (COOL_RE.test(name)) id = 'cool';
  else if (/Classical|World|Chinese|Folk/i.test(genre)) id = 'guofeng';
  else if (/Children|Anime|Soundtrack|Kids|Family/i.test(genre)) id = 'cute';
  else if (/Hip-Hop|Rap|Rock|Electronic|Dance|Alternative/i.test(genre)) id = 'cool';
  return MUSIC_GENRES[id];
}

export function getGenre(id) {
  return MUSIC_GENRES[id] || MUSIC_GENRES.pop;
}

export const PLAYER_TRACKS = [
  { id: 'qinghuaci', title: '青花瓷', artist: '周杰伦', query: '青花瓷 周杰伦', genreId: 'guofeng' },
  { id: 'xiaoxingxing', title: '小星星', artist: '儿歌', query: '小星星 儿歌', genreId: 'cute' },
  { id: 'shuangjiegun', title: '双截棍', artist: '周杰伦', query: '双截棍 周杰伦', genreId: 'cool' },
  { id: 'qingtian', title: '晴天', artist: '周杰伦', query: '晴天 周杰伦', genreId: 'pop' },
  { id: 'daoxiang', title: '稻香', artist: '周杰伦', query: '稻香 周杰伦', genreId: 'pop' },
  { id: 'guyongzhe', title: '孤勇者', artist: '陈奕迅', query: '孤勇者 陈奕迅', genreId: 'cool' },
];

export const QUICK_SEARCHES = ['青花瓷', '小星星', '双截棍', '晴天', '孤勇者'];

export function formatMusicTime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return '0:00';
  const total = Math.floor(value);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export async function searchMusicTracks(query, limit = 8) {
  const term = String(query ?? '').trim();
  if (!term) return [];
  const count = Math.min(Math.max(1, Number(limit) || 8), 25);
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=${count}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`音乐搜索失败（HTTP ${response.status}）`);
  const data = await response.json();
  const results = Array.isArray(data?.results) ? data.results : [];
  return results
    .filter((item) => item && item.previewUrl)
    .map((item, index) => {
      const title = item.trackName || term;
      const genre = classifyMusic(title, item.primaryGenreName || '');
      return {
        id: `itunes-${item.trackId ?? item.collectionId ?? index}`,
        title,
        artist: item.artistName || '未知歌手',
        previewUrl: item.previewUrl,
        artwork: item.artworkUrl100
          ? String(item.artworkUrl100).replace('100x100bb', '300x300bb')
          : '',
        genreName: item.primaryGenreName || '',
        genreId: genre.id,
        query: term,
        source: 'itunes',
      };
    });
}

const SYNTH_PATTERNS = {
  guofeng: {
    noteLen: 0.5,
    type: 'triangle',
    gain: 0.075,
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    bass: [130.81, 146.83, 164.81, 196.0],
  },
  cute: {
    noteLen: 0.23,
    type: 'square',
    gain: 0.035,
    notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5],
    bass: [261.63, 293.66, 329.63, 392.0],
  },
  cool: {
    noteLen: 0.28,
    type: 'sawtooth',
    gain: 0.04,
    notes: [220.0, 220.0, 261.63, 293.66, 220.0, 329.63, 293.66, 261.63],
    bass: [110.0, 110.0, 130.81, 146.83],
  },
  pop: {
    noteLen: 0.34,
    type: 'triangle',
    gain: 0.07,
    notes: [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63],
    bass: [130.81, 164.81, 196.0, 174.61],
  },
};

export const SYNTH_DURATION = 96;

// 本地旋律播放器：在线试听不可用时的兜底，支持播放 / 暂停 / 音量 / 进度
export function createSynthPlayer(genreId, { volume = 0.8 } = {}) {
  if (typeof window === 'undefined') return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  const pattern = SYNTH_PATTERNS[genreId] || SYNTH_PATTERNS.pop;
  let ctx;
  try {
    ctx = new AudioCtor();
  } catch {
    return null;
  }
  const master = ctx.createGain();
  const applyVolume = (value) => {
    const level = Math.max(0, Math.min(1, Number(value) || 0));
    try {
      master.gain.value = level * 0.9;
    } catch {
      // 忽略
    }
  };
  applyVolume(volume);
  master.connect(ctx.destination);

  let step = 0;
  let timer = null;
  let playing = false;
  let stopped = false;
  let baseElapsed = 0;
  let runStart = 0;

  const playTone = (freq, duration, type, gainValue) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.92);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration);
  };

  const playStep = () => {
    if (stopped) return;
    try {
      const note = pattern.notes[step % pattern.notes.length];
      playTone(note, pattern.noteLen, pattern.type, pattern.gain);
      if (step % 2 === 0) {
        const bass = pattern.bass[Math.floor(step / 2) % pattern.bass.length];
        playTone(bass, pattern.noteLen * 1.6, 'sine', pattern.gain * 0.9);
      }
      step += 1;
    } catch {
      // 忽略单次合成失败
    }
  };

  const getTime = () => {
    const extra = playing ? Date.now() - runStart : 0;
    return Math.min(SYNTH_DURATION, (baseElapsed + extra) / 1000);
  };

  const pause = () => {
    if (!playing) return;
    baseElapsed += Date.now() - runStart;
    playing = false;
    if (timer) clearInterval(timer);
    timer = null;
  };

  const start = () => {
    if (stopped || playing) return;
    playing = true;
    runStart = Date.now();
    try {
      ctx.resume?.();
    } catch {
      // 忽略
    }
    playStep();
    timer = setInterval(playStep, pattern.noteLen * 1000);
  };

  const stop = () => {
    if (stopped) return;
    baseElapsed = getTime() * 1000;
    playing = false;
    stopped = true;
    if (timer) clearInterval(timer);
    timer = null;
    try {
      ctx.close();
    } catch {
      // 忽略
    }
  };

  start();

  return {
    getTime,
    getDuration: () => SYNTH_DURATION,
    pause,
    play: start,
    stop,
    setVolume: applyVolume,
    isPlaying: () => playing,
  };
}
