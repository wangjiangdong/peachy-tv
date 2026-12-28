// 桃气小伴 · 声音、语音识别与音乐分类工具

// 12 种音色：通过系统语音 + 音高/语速组合模拟不同声线
export const VOICE_TIMBRES = [
  { id: 'sweet', name: '甜心蜜糖', desc: '软软糯糯的甜妹音', pitch: 1.42, rate: 1.02, hints: ['Xiaoxiao', 'Huihui', 'Yaoyao', 'Tingting', 'Meijia'] },
  { id: 'loli', name: '元气萝莉', desc: '清脆活泼的萝莉音', pitch: 1.72, rate: 1.12, hints: ['Xiaoyi', 'Xiaoxiao', 'Yaoyao'] },
  { id: 'boy', name: '清澈正太', desc: '阳光干净的少年音', pitch: 1.32, rate: 1.0, hints: ['Yunxi', 'Yunjian', 'Kangkang'] },
  { id: 'gentle', name: '温柔御姐', desc: '轻柔舒缓的姐姐音', pitch: 1.0, rate: 0.94, hints: ['Xiaoxiao', 'Huihui', 'Tingting'] },
  { id: 'cool', name: '清冷御姐', desc: '冷静低柔的声线', pitch: 0.9, rate: 0.96, hints: ['Xiaoyi', 'Huihui'] },
  { id: 'uncle', name: '沉稳大叔', desc: '低沉稳重的嗓音', pitch: 0.64, rate: 0.9, hints: ['Yunxi', 'Yunjian', 'Kangkang'] },
  { id: 'robot', name: '机械电子', desc: '带点机器人感的电子音', pitch: 0.72, rate: 1.16, hints: ['Yunxi', 'Kangkang', 'Tingting'] },
  { id: 'milky', name: '软萌奶音', desc: '奶呼呼的小宝宝音', pitch: 1.88, rate: 0.9, hints: ['Yaoyao', 'Xiaoyao', 'Xiaoxiao'] },
  { id: 'minion', name: '机灵小黄人', desc: '又快又俏皮的搞怪音', pitch: 2.0, rate: 1.32, hints: [] },
  { id: 'sloth', name: '慢吞吞树懒', desc: '慢条斯理的慵懒音', pitch: 0.96, rate: 0.68, hints: [] },
  { id: 'sparrow', name: '急性子麻雀', desc: '语速飞快的雀跃音', pitch: 1.3, rate: 1.55, hints: [] },
  { id: 'fairy', name: '空灵仙子', desc: '缥缈梦幻的仙气音', pitch: 1.55, rate: 0.84, hints: ['Xiaoxiao', 'Huihui'] },
  { id: 'devil', name: '小恶魔低语', desc: '带点坏坏的低声线', pitch: 0.8, rate: 1.06, hints: ['Yunxi', 'Yunjian'] },
];

export function getTimbre(id) {
  return VOICE_TIMBRES.find((item) => item.id === id) || VOICE_TIMBRES[0];
}

export function pickSystemVoice(timbre, voices) {
  const list = Array.isArray(voices) ? voices : [];
  const zh = list.filter((voice) => /^zh/i.test(voice.lang || '') || /Chinese|中文|普通话/i.test(voice.name || ''));
  const pool = zh.length > 0 ? zh : list;
  if (pool.length === 0) return null;
  for (const hint of timbre.hints || []) {
    const match = pool.find((voice) => (voice.name || '').toLowerCase().includes(hint.toLowerCase()));
    if (match) return match;
  }
  return pool[0];
}

let activeCancel = null;

export function cancelSpeech() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // 忽略浏览器兼容错误
    }
  }
  if (activeCancel) {
    const cancel = activeCancel;
    activeCancel = null;
    cancel();
  }
}

// 朗读一段文字；返回取消函数。无语音合成环境（如部分 WebView）也会按阅读节奏回调 onEnd。
export function speakText(text, { timbreId = 'sweet', onStart, onEnd } = {}) {
  const content = String(text ?? '').trim();
  if (!content) {
    onEnd?.();
    return () => {};
  }
  if (activeCancel) {
    const previous = activeCancel;
    activeCancel = null;
    previous();
  }
  const timbre = getTimbre(timbreId);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const Utterance = typeof window !== 'undefined' ? window.SpeechSynthesisUtterance : null;
  let finished = false;
  let timer = null;

  const finish = () => {
    if (finished) return;
    finished = true;
    if (timer) clearTimeout(timer);
    if (activeCancel === cancel) activeCancel = null;
    onEnd?.();
  };
  const cancel = () => {
    if (finished) return;
    finished = true;
    if (timer) clearTimeout(timer);
    if (activeCancel === cancel) activeCancel = null;
    try {
      synth?.cancel();
    } catch {
      // 忽略
    }
  };
  activeCancel = cancel;

  const fallbackDuration = Math.min(7000, 800 + content.length * 160);
  if (!synth || !Utterance) {
    onStart?.();
    timer = setTimeout(finish, fallbackDuration);
    return cancel;
  }

  let utterance;
  try {
    utterance = new Utterance(content);
  } catch {
    onStart?.();
    timer = setTimeout(finish, fallbackDuration);
    return cancel;
  }
  utterance.lang = 'zh-CN';
  utterance.pitch = timbre.pitch;
  utterance.rate = timbre.rate;
  utterance.volume = 1;
  try {
    const voice = pickSystemVoice(timbre, synth.getVoices());
    if (voice) utterance.voice = voice;
  } catch {
    // 忽略 voices 读取失败
  }
  utterance.onend = finish;
  utterance.onerror = finish;
  onStart?.();
  try {
    synth.cancel();
    synth.speak(utterance);
  } catch {
    finish();
    return cancel;
  }
  // 部分环境 speechSynthesis 不会触发 onend，用看门狗兜底
  const estimate = Math.min(15000, 1600 + (content.length * 240) / Math.max(0.5, timbre.rate));
  timer = setTimeout(finish, estimate);
  return cancel;
}

export function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isRecognitionSupported() {
  return Boolean(getRecognitionCtor());
}

// 音乐类型 → 服装 / 动作映射
export const MUSIC_GENRES = {
  guofeng: {
    id: 'guofeng',
    label: '古风',
    outfits: ['qipao', 'hanfu'],
    action: 'guofengDance',
    expression: 'gentle',
    bubble: '一袭淡青古装，为你轻舞～',
  },
  cute: {
    id: 'cute',
    label: '可爱',
    outfits: ['jk', 'lolita'],
    action: 'cuteDance',
    expression: 'happy',
    bubble: '粉粉的装扮，一起蹦蹦跳跳！',
  },
  cool: {
    id: 'cool',
    label: '潮流',
    outfits: ['cool'],
    action: 'coolDance',
    expression: 'cool',
    bubble: '节奏响起，酷酷地跳起来！',
  },
  pop: {
    id: 'pop',
    label: '流行',
    outfits: ['tshirt'],
    action: 'dance',
    expression: 'happy',
    bubble: '跟着音乐摇摆起来～',
  },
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

export async function searchMusicPreview(songName) {
  const term = String(songName ?? '').trim();
  if (!term) return null;
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=1`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`音乐搜索失败（HTTP ${response.status}）`);
  const data = await response.json();
  const list = Array.isArray(data?.results) ? data.results : [];
  const track = list.find((item) => item && item.previewUrl) || null;
  if (!track) return null;
  return {
    title: track.trackName || term,
    artist: track.artistName || '',
    previewUrl: track.previewUrl,
    genreName: track.primaryGenreName || '',
  };
}
