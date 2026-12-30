// ZWL · 次元音乐盒：妖狐音乐接口（酷狗 / Tidal）、标签推荐、热门榜单与本地旋律兜底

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

export const QUICK_SEARCHES = ['二次元', '甜歌', '古风', '周杰伦', '治愈'];

// ---------- 妖狐音乐接口 ----------

export const YAOHUD_API_KEY = 'uRedDLPCaHqLgMYazRe';
const MUSIC_BASE_URL = import.meta.env?.BASE_URL || '/';
// 每周由 GitHub Actions 从妖狐接口自动刷新的音乐快照（接口不可用时兜底）
export const MUSIC_FEED_FILE = `${MUSIC_BASE_URL}live-music/music.json`;
export const MUSIC_SNAPSHOT_TTL = 7 * 24 * 60 * 60 * 1000;
export const YAOHUD_ENDPOINTS = {
  kg: 'https://api.yaohud.cn/api/music/kg',
  tidal: 'https://api.yaohud.cn/api/music/tidal',
  wy: 'https://api.yaohud.cn/api/music/wy',
};
export const MUSIC_SOURCES = {
  kg: { id: 'kg', label: '酷狗', color: '#6FA8FF' },
  tidal: { id: 'tidal', label: 'Tidal', color: '#9B7BFF' },
  wy: { id: 'wy', label: '网易云', color: '#F25C78' },
};

// 网易云接口一次只返回一首（按 n 序号翻页），搜索与热歌榜按需多取几首
export const WY_SEARCH_LIMIT = 6;
export const WY_HOT_LIMIT = 3;
export const HOT_CHART_QUERY = '热歌榜';
// TOP 排行榜最多展示前 50 名，前端每页展示 10 名，下滑时继续加载
export const TOP_CHART_LIMIT = 50;
export const TOP_CHART_PAGE_SIZE = 10;
// 接口单个榜单只返回 10 余首，下滑加载更多时依次请求其他榜单并去重补足前 50 名
export const HOT_CHART_PAGES = [
  [HOT_CHART_QUERY],
  ['飙升榜', '新歌榜'],
  ['流行榜', '热播榜'],
  ['抖音热歌', '网络热歌'],
  ['TOP500', '古风榜'],
];
export const HOT_CHART_QUERIES = HOT_CHART_PAGES.flat();

export const MUSIC_TAGS = {
  anime: { id: 'anime', label: '二次元', query: '二次元', color: '#A78BFA', emoji: '✨' },
  cute: { id: 'cute', label: '可爱', query: '可爱', color: '#FF8FB8', emoji: '🎀' },
  sweet: { id: 'sweet', label: '甜歌', query: '甜歌', color: '#FF9FC8', emoji: '🍬' },
  guofeng: { id: 'guofeng', label: '古风', query: '古风', color: '#6FC9B5', emoji: '🏮' },
  healing: { id: 'healing', label: '治愈', query: '治愈', color: '#7FD2FF', emoji: '🌈' },
  japanese: { id: 'japanese', label: '日系', query: '日语', color: '#FF9FC8', emoji: '🌸' },
  cantonese: { id: 'cantonese', label: '粤语', query: '粤语', color: '#8BC7FF', emoji: '🎐' },
  rock: { id: 'rock', label: '摇滚', query: '摇滚', color: '#F48FB1', emoji: '🎸' },
  rap: { id: 'rap', label: '说唱', query: '说唱', color: '#7C78E8', emoji: '🎤' },
  folk: { id: 'folk', label: '民谣', query: '民谣', color: '#9DC8A9', emoji: '🍃' },
  sad: { id: 'sad', label: '伤感', query: '伤感', color: '#7FA8E8', emoji: '🌧️' },
  classic: { id: 'classic', label: '经典', query: '经典老歌', color: '#B8A1E8', emoji: '📼' },
  pop: { id: 'pop', label: '流行', query: '流行', color: '#B49BFF', emoji: '💜' },
};

export const DEFAULT_RECOMMEND_TAGS = ['anime', 'cute', 'sweet'];

const TAG_RULES = [
  ['anime', /(二次元|动漫|动画|番剧|进击的巨人|龙族|鬼灭|火影|海贼|柯南|初音|洛天依|vocaloid|泽野|米津|yoasobi|aimer|lisa|eva|原声|ost)/i],
  ['japanese', /[\u3040-\u30ff]|日语|日文|宇多田|米津玄師|radwimps|あいみょん|ado|one last kiss/i],
  ['guofeng', /(古风|国风|戏腔|汉服|琵琶|古筝|笛子|二胡|青花瓷|兰亭序|发如雪|牵丝戏|半壶纱|红昭愿|九张机|明月|长安|江山|红尘|相思|桃花|江湖|一曲|白衣)/],
  ['cute', /(可爱|可愛|甜|萌|糖果|棉花糖|小星星|恋爱|爱你|告白|喜欢|甜心|少女|心跳|草莓|可爱くて|kawaii|sweet|love|baby)/i],
  ['sweet', /(有点甜|恋爱|甜|心动|告白|小幸运|满满|幸福|在一起|给你|圈住)/],
  ['rock', /(摇滚|乐队|吉他|rock|王妃|萧敬腾|回春丹|着魔|怒放|嘶吼|鲜花)/i],
  ['rap', /(说唱|rap|hip-hop|hiphop|嘻哈|mc|厂牌|punchline)/i],
  ['folk', /(民谣|南方|北方|远方|故乡|赵雷|宋冬野|陈粒|房东的猫|马頔|柳爽)/],
  ['sad', /(伤感|分手|眼泪|孤单|遗憾|难过|想念|回忆|离别|失去|痛|哭|我怀念的|说好的幸福|哪里都是你|恋人)/],
  ['healing', /(治愈|温暖|阳光|微风|春天|樱花|小幸运|勇气|明天|希望|healing|自愈)/i],
  ['cantonese', /(粤语|港乐|陈奕迅|容祖儿|杨千嬅|李克勤|beyond|twins|张敬轩)/i],
  ['classic', /(经典|老歌|怀旧|周杰伦|邓丽君|张学友|王菲|刘德华|林俊杰|孙燕姿|蔡依林|she|s.h.e)/i],
  ['pop', /(流行|pop|华语|mandopop)/i],
];

function normalizeKey(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\s\-_/·.,，。!！?？'"“”‘’()（）[\]【】]/g, '');
}

function toHttpsUrl(value) {
  const url = String(value ?? '').trim();
  if (!url) return '';
  if (url.startsWith('http://')) return `https://${url.slice(7)}`;
  return url;
}

// Tidal 封面代理返回的 id 实际是 Tidal 官方图片 UUID，可直接还原为官方 CDN 地址
function buildTidalDirectArtwork(url) {
  const text = String(url ?? '');
  if (!/tidal/i.test(text)) return '';
  const match = text.match(
    /([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})/,
  );
  if (!match) return '';
  return `https://resources.tidal.com/images/${match[1].replace(/-/g, '/')}/320x320.jpg`;
}

export function deriveMusicTags(input) {
  const source = input && typeof input === 'object'
    ? [input.title, input.artist, input.album, input.genreName].filter(Boolean).join(' ')
    : String(input ?? '');
  const tags = [];
  for (const [id, pattern] of TAG_RULES) {
    if (pattern.test(source) && !tags.includes(id)) tags.push(id);
  }
  if (!tags.length) tags.push('pop');
  return tags.slice(0, 4);
}

export function getMusicTag(id) {
  return MUSIC_TAGS[id] || null;
}

function genreFromTags(tags) {
  if (tags.includes('guofeng')) return 'guofeng';
  if (tags.includes('cute') || tags.includes('sweet') || tags.includes('anime')) return 'cute';
  if (tags.includes('rock') || tags.includes('rap')) return 'cool';
  return 'pop';
}

export function normalizeYaohudTrack(rawSong, source = 'kg', query = '') {
  if (!rawSong || typeof rawSong !== 'object') return null;
  const title = String(rawSong.name ?? rawSong.title ?? rawSong.songname ?? '').trim();
  if (!title) return null;
  const artist =
    String(rawSong.singer ?? rawSong.artist ?? rawSong.author ?? rawSong.songname ?? '').trim() ||
    '未知歌手';
  const album = String(rawSong.album ?? '').trim();
  const index = Math.max(0, Math.floor(Number(rawSong.n ?? rawSong.index ?? 0) || 0));
  const safeSource = YAOHUD_ENDPOINTS[source] ? source : 'kg';
  const rawArtwork = toHttpsUrl(
    rawSong.image || rawSong.cover || rawSong.pic || rawSong.picture || rawSong.artwork || '',
  );
  const tidalDirect = safeSource === 'tidal' ? buildTidalDirectArtwork(rawArtwork) : '';
  const artwork = tidalDirect || rawArtwork;
  const artworkAlt = tidalDirect ? rawArtwork : '';
  const tags = deriveMusicTags({ title, artist, album });
  const id = `${safeSource}:${normalizeKey(title)}|${normalizeKey(artist)}`;
  return {
    id,
    source: safeSource,
    query: String(query || '').trim(),
    index,
    title,
    artist,
    album,
    artwork,
    artworkAlt,
    tags,
    genreId: genreFromTags(tags),
    duration: Number(rawSong.duration) > 0 ? Number(rawSong.duration) : 0,
  };
}

// 网易云接口返回单曲详情（name / songname 歌手 / picture 封面），转成与酷狗 Tidal 一致的歌曲结构
function normalizeWyTrack(data, query, index) {
  if (!data || typeof data !== 'object') return null;
  const safeIndex = Number(index) > 0 ? Math.floor(Number(index)) : 1;
  const raw = {
    ...data,
    n: safeIndex,
    name: data.name || data.title || data.songtitle || '',
    singer: data.singer || data.artist || data.songname || '',
    cover: data.cover || data.picture || data.pic || data.image || '',
  };
  const track = normalizeYaohudTrack(raw, 'wy', query);
  if (!track) return null;
  return { ...track, index: safeIndex, query: String(query || '').trim() };
}

function parseSongText(text, source, query) {
  const lines = String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const songs = [];
  for (const line of lines) {
    const match = line.match(/^(\d+)\s*[:：]\s*(.+?)\s*[—–-]\s*(.+?)(?:\s*\*\s*(.+?))?(?:\[收费\])?$/);
    if (!match) continue;
    songs.push({
      n: Number(match[1]),
      name: match[2].trim(),
      singer: match[3].trim(),
      album: (match[4] || '').trim(),
    });
  }
  return songs
    .map((song) => normalizeYaohudTrack(song, source, query))
    .filter(Boolean);
}

export function buildYaohudUrl(source, params = {}, key = YAOHUD_API_KEY) {
  const endpoint = YAOHUD_ENDPOINTS[source];
  if (!endpoint) throw new Error('不支持的音乐来源');
  const url = new URL(endpoint);
  url.searchParams.set('key', String(params.key || key || ''));
  if (params.msg !== undefined && params.msg !== null && String(params.msg).trim()) {
    url.searchParams.set('msg', String(params.msg).trim());
  }
  if (params.n !== undefined && params.n !== null && params.n !== '' && Number(params.n) > 0) {
    url.searchParams.set('n', String(Math.floor(Number(params.n))));
  }
  if (params.g !== undefined && params.g !== null && params.g !== '' && Number(params.g) > 0) {
    url.searchParams.set('g', String(Math.floor(Number(params.g))));
  }
  return url.toString();
}

const MUSIC_QUEUE_GAP = 280;

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

let musicQueue = Promise.resolve();

function enqueueMusicRequest(task, gap = MUSIC_QUEUE_GAP) {
  const run = musicQueue.then(task, task);
  musicQueue = run.then(
    () => delay(gap),
    () => delay(gap),
  );
  return run;
}

export async function yaohudRequest(source, params = {}, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持网络请求');
  const baseUrl = buildYaohudUrl(source, params, options.key);
  const gap = options.fetchImpl ? 0 : options.gap ?? MUSIC_QUEUE_GAP;
  const maxAttempts = Math.max(1, Number(options.attempts) || 2);
  return enqueueMusicRequest(async () => {
    let lastError = null;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      // 接口会拒绝未配置的额外参数（如 _t），重试时不追加查询参数，改用 no-store 绕开缓存
      let signal;
      try {
        signal =
          typeof AbortSignal !== 'undefined' && AbortSignal.timeout
            ? AbortSignal.timeout(options.timeout ?? 18000)
            : undefined;
      } catch {
        signal = undefined;
      }
      let response;
      try {
        response = await fetchImpl(baseUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal,
        });
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts - 1) {
          await delay(450 + attempt * 350);
          continue;
        }
        throw new Error('音乐接口网络连接失败，请稍后重试');
      }
      if (!response || !response.ok) {
        const status = response?.status ?? '网络错误';
        lastError = new Error(`音乐接口请求失败（HTTP ${status}）`);
        const retryable = !response || Number(status) >= 500 || Number(status) === 429;
        if (retryable && attempt < maxAttempts - 1) {
          await delay(500 + attempt * 450);
          continue;
        }
        throw lastError;
      }
      let payload;
      try {
        payload = await response.json();
      } catch {
        lastError = new Error('音乐接口返回了无法解析的数据');
        if (attempt < maxAttempts - 1) {
          await delay(450 + attempt * 350);
          continue;
        }
        throw lastError;
      }
      if (!payload || Number(payload.code) !== 200) {
        const message = String(payload?.msg || '音乐接口返回异常');
        throw new Error(message);
      }
      return payload;
    }
    throw lastError || new Error('音乐接口请求失败');
  }, gap);
}

export async function fetchMusicList(source, rawQuery, options = {}) {
  const query = String(rawQuery ?? '').trim();
  if (!query) return [];
  if (source === 'wy') {
    const limit = Math.max(1, Math.min(Number(options.limit) || WY_SEARCH_LIMIT, 10));
    const tracks = [];
    const seen = new Set();
    for (let index = 1; index <= limit; index += 1) {
      try {
        const payload = await yaohudRequest('wy', { msg: query, n: index }, options);
        const track = normalizeWyTrack(payload?.data, query, index);
        if (track && !seen.has(track.id)) {
          seen.add(track.id);
          tracks.push(track);
        }
      } catch (error) {
        if (index === 1) throw error;
        break;
      }
    }
    return tracks;
  }
  const payload = await yaohudRequest(source, { msg: query }, options);
  const data = payload.data || {};
  const rawSongs = Array.isArray(data.songs) ? data.songs : [];
  const tracks = rawSongs
    .map((song) => normalizeYaohudTrack(song, source, query))
    .filter(Boolean);
  if (tracks.length) return tracks;
  return parseSongText(data.text, source, query);
}

function trackDedupeKey(track) {
  return `${normalizeKey(track.title)}|${normalizeKey(track.artist)}`;
}

export function hotChartTrackKey(track) {
  return trackDedupeKey(track);
}

export async function fetchHotChart(options = {}) {
  const queries =
    Array.isArray(options.queries) && options.queries.length
      ? options.queries.map((query) => String(query ?? '').trim()).filter(Boolean)
      : [HOT_CHART_QUERY];
  const includeWy = options.includeWy !== false && queries.includes(HOT_CHART_QUERY);
  const limit = Math.max(1, Math.floor(Number(options.limit) || TOP_CHART_LIMIT));
  const startRank = Math.max(1, Math.floor(Number(options.startRank) || 1));
  const excluded =
    options.exclude instanceof Set
      ? options.exclude
      : new Set(Array.isArray(options.exclude) ? options.exclude : []);
  const seen = new Set();
  const merged = [];
  const sources = { kg: false, tidal: false, wy: false };
  let lastError = null;
  for (const query of queries) {
    if (merged.length >= limit) break;
    const [kgResult, tidalResult, wyResult] = await Promise.allSettled([
      fetchMusicList('kg', query, options),
      fetchMusicList('tidal', query, options),
      includeWy && query === HOT_CHART_QUERY
        ? fetchMusicList('wy', query, { ...options, limit: WY_HOT_LIMIT })
        : Promise.resolve([]),
    ]);
    const kgTracks = kgResult.status === 'fulfilled' ? kgResult.value : [];
    const tidalTracks = tidalResult.status === 'fulfilled' ? tidalResult.value : [];
    const wyTracks = wyResult.status === 'fulfilled' ? wyResult.value : [];
    if (kgResult.status === 'rejected') lastError = lastError || kgResult.reason;
    if (tidalResult.status === 'rejected') lastError = lastError || tidalResult.reason;
    if (wyResult.status === 'rejected') lastError = lastError || wyResult.reason;
    if (kgTracks.length) sources.kg = true;
    if (tidalTracks.length) sources.tidal = true;
    if (wyTracks.length) sources.wy = true;
    const max = Math.max(kgTracks.length, tidalTracks.length, wyTracks.length);
    for (let i = 0; i < max && merged.length < limit; i += 1) {
      for (const item of [kgTracks[i], tidalTracks[i], wyTracks[i]]) {
        if (!item) continue;
        const key = trackDedupeKey(item);
        if (seen.has(key) || excluded.has(key)) continue;
        seen.add(key);
        merged.push({ ...item, rank: startRank + merged.length });
        if (merged.length >= limit) break;
      }
    }
  }
  if (!merged.length && !sources.kg && !sources.tidal && !sources.wy) {
    throw new Error(lastError?.message || '热门榜单暂时无法获取');
  }
  return {
    tracks: merged,
    sources,
  };
}

export function pickRecommendTagIds(history = [], refresh = 0, limit = 2) {
  const recent = Array.isArray(history) ? history.slice(0, 10) : [];
  const counts = new Map();
  const recency = new Map();
  recent.forEach((track, index) => {
    const rawTags = Array.isArray(track?.tags) ? track.tags : deriveMusicTags(track || {});
    const tags = rawTags.filter((id) => MUSIC_TAGS[id]);
    tags.forEach((tagId, tagIndex) => {
      counts.set(tagId, (counts.get(tagId) || 0) + 1);
      if (!recency.has(tagId)) recency.set(tagId, index * 10 + tagIndex);
    });
  });
  let ranked = [...counts.keys()].sort(
    (a, b) => counts.get(b) - counts.get(a) || recency.get(a) - recency.get(b) || a.localeCompare(b),
  );
  if (!ranked.length) ranked = [...DEFAULT_RECOMMEND_TAGS];
  for (const id of DEFAULT_RECOMMEND_TAGS) {
    if (!ranked.includes(id)) ranked.push(id);
  }
  for (const id of Object.keys(MUSIC_TAGS)) {
    if (ranked.length >= limit + 2) break;
    if (!ranked.includes(id)) ranked.push(id);
  }
  const offset = ((Math.floor(Number(refresh) || 0) % ranked.length) + ranked.length) % ranked.length;
  const count = Math.min(Math.max(1, Number(limit) || 2), ranked.length);
  return Array.from({ length: count }, (_, i) => ranked[(offset + i) % ranked.length]);
}

export async function fetchRecommendations({ history = [], refresh = 0, options = {} } = {}) {
  const tagIds = pickRecommendTagIds(history, refresh, 2);
  const results = await Promise.allSettled(
    tagIds.map((tagId) => fetchMusicList('kg', MUSIC_TAGS[tagId].query, options)),
  );
  const seen = new Set((Array.isArray(history) ? history : []).map((track) => track?.id).filter(Boolean));
  const tracks = [];
  let failure = null;
  results.forEach((result, index) => {
    if (result.status !== 'fulfilled') {
      failure = result.reason;
      return;
    }
    for (const track of result.value) {
      if (seen.has(track.id)) continue;
      seen.add(track.id);
      tracks.push({ ...track, reasonTag: tagIds[index] });
    }
  });
  if (!tracks.length && results.every((result) => result.status === 'rejected')) {
    const fallbackTracks = await fetchMusicList('tidal', MUSIC_TAGS[tagIds[0]].query, options);
    for (const track of fallbackTracks) {
      if (seen.has(track.id)) continue;
      seen.add(track.id);
      tracks.push({ ...track, reasonTag: tagIds[0] });
    }
  }
  if (!tracks.length && results.every((result) => result.status === 'rejected')) {
    throw new Error(failure?.message || '推荐暂时无法获取');
  }
  return {
    tracks: tracks.slice(0, 12),
    tags: tagIds,
    basedOn: Array.isArray(history) && history[0] ? history[0].title || '' : '',
  };
}

function cleanSnapshotTrack(value) {
  if (!value || typeof value !== 'object') return null;
  const title = String(value.title ?? '').trim();
  if (!title) return null;
  const artist = String(value.artist ?? '未知歌手').trim() || '未知歌手';
  const album = String(value.album ?? '').trim();
  const source = MUSIC_SOURCES[value.source] ? value.source : 'kg';
  const rawTags = Array.isArray(value.tags) ? value.tags.filter((id) => MUSIC_TAGS[id]) : [];
  const tags = rawTags.length ? rawTags : deriveMusicTags({ title, artist, album });
  const track = {
    id: String(value.id || `${source}:${normalizeKey(title)}|${normalizeKey(artist)}`),
    source,
    query: String(value.query || `${title} ${artist}`.trim()),
    index: Number(value.index) > 0 ? Math.floor(Number(value.index)) : 0,
    title,
    artist,
    album,
    artwork: toHttpsUrl(value.artwork),
    artworkAlt: toHttpsUrl(value.artworkAlt),
    tags,
    genreId: MUSIC_GENRES[value.genreId] ? value.genreId : genreFromTags(tags),
    duration: Number(value.duration) > 0 ? Number(value.duration) : 0,
  };
  if (Number(value.rank) > 0) track.rank = Math.floor(Number(value.rank));
  if (value.reasonTag && MUSIC_TAGS[value.reasonTag]) track.reasonTag = value.reasonTag;
  return track;
}

/**
 * 清洗每周音乐快照（热歌榜 + 各标签歌曲池）
 */
export function normalizeMusicSnapshot(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('音乐快照格式不正确');
  const rawHot = Array.isArray(payload.hotChart)
    ? payload.hotChart
    : Array.isArray(payload.hotChart?.tracks)
      ? payload.hotChart.tracks
      : [];
  const seenHot = new Set();
  const hotChart = [];
  rawHot.forEach((raw) => {
    const track = cleanSnapshotTrack(raw);
    if (!track || seenHot.has(track.id) || hotChart.length >= TOP_CHART_LIMIT) return;
    seenHot.add(track.id);
    hotChart.push({ ...track, rank: hotChart.length + 1 });
  });
  const tagPools = {};
  const rawPools = payload.tagPools && typeof payload.tagPools === 'object' ? payload.tagPools : {};
  Object.keys(MUSIC_TAGS).forEach((tagId) => {
    if (!Array.isArray(rawPools[tagId])) return;
    const pool = [];
    const seen = new Set();
    rawPools[tagId].forEach((raw) => {
      const track = cleanSnapshotTrack(raw);
      if (!track || seen.has(track.id) || pool.length >= 12) return;
      seen.add(track.id);
      pool.push({ ...track, reasonTag: tagId });
    });
    if (pool.length) tagPools[tagId] = pool;
  });
  if (!hotChart.length && Object.keys(tagPools).length === 0) {
    throw new Error('音乐快照为空');
  }
  return {
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : '',
    hotChart,
    hotChartSources: {
      kg: Boolean(payload.hotChartSources?.kg ?? hotChart.some((track) => track.source === 'kg')),
      tidal: Boolean(payload.hotChartSources?.tidal ?? hotChart.some((track) => track.source === 'tidal')),
      wy: Boolean(payload.hotChartSources?.wy ?? hotChart.some((track) => track.source === 'wy')),
    },
    tagPools,
  };
}

let musicSnapshotPromise = null;

/**
 * 加载每周音乐快照（同一次会话内只请求一次，失败后可重试）
 */
export async function loadMusicSnapshot({
  fetchImpl = globalThis.fetch,
  timeoutMs = 8000,
  force = false,
} = {}) {
  if (!force && musicSnapshotPromise) return musicSnapshotPromise;
  const task = (async () => {
    if (typeof fetchImpl !== 'function') throw new Error('当前环境不支持网络请求');
    let response;
    try {
      const signal =
        typeof AbortSignal !== 'undefined' && AbortSignal.timeout
          ? AbortSignal.timeout(timeoutMs)
          : undefined;
      response = await fetchImpl(MUSIC_FEED_FILE, {
        headers: { Accept: 'application/json' },
        signal,
      });
    } catch {
      throw new Error('音乐快照读取失败');
    }
    if (!response || !response.ok) {
      throw new Error(`音乐快照请求失败（HTTP ${response?.status ?? '网络错误'}）`);
    }
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error('音乐快照格式不正确');
    }
    return normalizeMusicSnapshot(payload);
  })();
  musicSnapshotPromise = task;
  task.catch(() => {
    if (musicSnapshotPromise === task) musicSnapshotPromise = null;
  });
  return task;
}

/**
 * 接口不可用时，从每周快照里按历史标签挑选推荐歌曲
 */
export function pickSnapshotRecommendations(snapshot, history = [], refresh = 0) {
  const pools = snapshot?.tagPools && typeof snapshot.tagPools === 'object' ? snapshot.tagPools : {};
  const wanted = pickRecommendTagIds(history, refresh, 2);
  let tagIds = wanted.filter((id) => Array.isArray(pools[id]) && pools[id].length > 0);
  if (!tagIds.length) {
    tagIds = Object.keys(pools).slice(0, 2);
  }
  const seen = new Set((Array.isArray(history) ? history : []).map((track) => track?.id).filter(Boolean));
  const tracks = [];
  const max = Math.max(0, ...tagIds.map((id) => pools[id]?.length || 0));
  for (let i = 0; i < max && tracks.length < 12; i += 1) {
    for (const tagId of tagIds) {
      const track = pools[tagId]?.[i];
      if (!track || seen.has(track.id)) continue;
      seen.add(track.id);
      tracks.push({ ...track, reasonTag: tagId });
      if (tracks.length >= 12) break;
    }
  }
  return {
    tracks,
    tags: tagIds,
    basedOn: Array.isArray(history) && history[0] ? history[0].title || '' : '',
  };
}

export async function fetchTrackDetail(source, query, index, options = {}) {
  const payload = await yaohudRequest(source, { msg: query, n: index }, options);
  const data = payload.data || {};
  return {
    source,
    name: String(data.name ?? '').trim(),
    artist: String(data.singer ?? data.artist ?? data.songname ?? '').trim(),
    url: toHttpsUrl(
      data.play_url || data.musicurl || data.url || data.playUrl || data.src || '',
    ),
    artwork: toHttpsUrl(data.cover || data.picture || data.pic || data.image || ''),
    duration: Number(data.duration) > 0 ? Number(data.duration) : 0,
  };
}

function nameMatches(a, b) {
  const left = normalizeKey(a);
  const right = normalizeKey(b);
  if (!left || !right) return false;
  return left === right || left.includes(right) || right.includes(left);
}

export async function resolveTrackPlayUrl(track, options = {}) {
  if (!track || track.localOnly) return null;
  const order =
    track.source === 'wy'
      ? ['wy', 'kg', 'tidal']
      : track.source === 'tidal'
        ? ['tidal', 'kg', 'wy']
        : ['kg', 'tidal', 'wy'];
  for (const source of order) {
    if (track.source === source && track.query && Number(track.index) > 0) {
      try {
        const detail = await fetchTrackDetail(source, track.query, track.index, options);
        if (detail.url && (!detail.name || nameMatches(detail.name, track.title))) {
          return { ...detail, source };
        }
      } catch {
        // 换搜索兜底
      }
    }
    const searchQuery = `${track.title} ${track.artist && track.artist !== '未知歌手' ? track.artist : ''}`.trim();
    try {
      const list = await fetchMusicList(
        source,
        searchQuery,
        source === 'wy' ? { ...options, limit: 3 } : options,
      );
      const match = list.find((item) => nameMatches(item.title, track.title)) || list[0];
      if (!match) continue;
      const detail = await fetchTrackDetail(source, match.query, match.index, options);
      if (detail.url) return { ...detail, source };
    } catch {
      // 尝试下一个来源
    }
  }
  return null;
}

export function mergeRecentlyPlayed(history, track, max = 12) {
  if (!track || !track.id) return Array.isArray(history) ? history.slice(0, max) : [];
  const list = Array.isArray(history) ? history : [];
  return [track, ...list.filter((item) => item && item.id !== track.id)].slice(0, max);
}

export function toggleFavoriteTrack(favorites, track) {
  const list = Array.isArray(favorites) ? favorites : [];
  if (!track || !track.id) return list;
  if (list.some((item) => item.id === track.id)) {
    return list.filter((item) => item.id !== track.id);
  }
  return [track, ...list];
}

export function isFavoriteTrack(favorites, id) {
  return Array.isArray(favorites) && favorites.some((item) => item.id === id);
}

export function formatMusicTime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return '0:00';
  const total = Math.floor(value);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

// ---------- 本地旋律兜底 ----------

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

// 本地旋律播放器：音乐接口不可用时的兜底，支持播放 / 暂停 / 音量 / 进度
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
