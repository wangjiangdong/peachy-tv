import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCmsPayload, isYaohudDramaItem, parseYaohudYingshiDetail } from '../src/lib/sources.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = path.join(ROOT, 'public', 'live-feed');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'feed.json');
const MOVIE_OUTPUT_DIR = path.join(ROOT, 'public', 'live-movies');
const MOVIE_OUTPUT_FILE = path.join(MOVIE_OUTPUT_DIR, 'movies.json');

// 多源电视剧资源接口：只采集电视剧分类，过滤伦理/成人/短剧等无关内容
const SOURCE_DEFINITIONS = [
  {
    id: 'lzi',
    name: '量子资源',
    urls: [
      'http://cj.lziapi.com/api.php/provide/vod/from/lzm3u8',
      'https://lzzyapi.com/api.php/provide/vod/from/lzm3u8/',
    ],
  },
  { id: 'hn', name: '红牛资源', urls: ['http://hongniuzy2.com/api.php/provide/vod/from/hnm3u8'] },
  { id: 'open', name: '开放电影', urls: ['http://vod-demo.onrender.com/pubdovod.php'] },
  { id: 'zyku', name: '优质资源库', urls: ['http://api.1080zyku.com/inc/api.php/provide/vod'] },
  { id: 'kan39', name: '39影視', urls: ['http://39kan.com/api.php/provide/vod'] },
  { id: 'tt', name: '天堂资源', urls: ['http://vipmv.cc/api.php/provide/vod'] },
  { id: 'leho', name: '乐活影视', urls: ['http://lehootv.com/api.php/provide/vod'] },
  { id: 'trj', name: '唐人街', urls: ['http://tangrenjie.tv/api.php/provide/vod'] },
  { id: 'kd', name: '酷点资源', urls: ['http://api.kuapi.cc/api.php/provide/vod'] },
  { id: 'wl', name: '卧龙资源', urls: ['http://collect.wolongzyw.com/api.php/provide/vod'] },
  { id: 'kd2', name: '酷点资源2', urls: ['http://kudian10.com/api.php/provide/vod'] },
  { id: 'yk', name: '影库资源网', urls: ['http://api.ykapi.net/api.php/provide/vod'] },
  { id: 'kc', name: '快车资源', urls: ['http://caiji.kczyapi.com/api.php/provide/vod/from/kcm3u8'] },
  { id: 'ttzy', name: '探探资源', urls: ['http://apittzy.com/api.php/provide/vod'] },
  { id: 'sd', name: '閃電資源', urls: ['http://sdzyapi.com/api.php/provide/vod/from/sdm3u8'] },
  { id: 'jy', name: '金鹰资源', urls: ['http://jyzyapi.com/provide/vod/from/jinyingm3u8'] },
  { id: 'gs', name: '光速资源', urls: ['http://api.guangsuapi.com/api.php/provide/vod/from/gsm3u8'] },
  { id: 'ly', name: '老鸭资源采集', urls: ['http://api.apilyzy.com/api.php/provide/vod'] },
  { id: 'uku', name: 'U酷资源', urls: ['http://api.ukuapi.com/api.php/provide/vod'] },
  { id: 'bdx', name: '北斗星资源', urls: ['http://m3u8.bdxzyapi.com/api.php/provide/vod'] },
  { id: 'yh', name: '樱花资源网', urls: ['http://m3u8.apiyhzy.com/api.php/provide/vod'] },
  { id: 'sd2', name: '闪电资源', urls: ['http://sdzyapi.com/api.php/provide/vod'] },
  { id: 'fs', name: '飞速资源', urls: ['http://feisuzy.com/api.php/provide/vod'] },
  { id: 'kb', name: '快播资源', urls: ['http://www.kuaibozy.com/api.php/provide/vod'] },
  { id: 'bd', name: '百度资源', urls: ['http://api.apibdzy.com/api.php/provide/vod'] },
  { id: 'ad', name: '艾旦影视', urls: ['http://lovedan.net/api.php/provide/vod'] },
  { id: 'ph', name: '飘花电影', urls: ['http://www.zzrhgg.com/api.php/provide/vod'] },
  { id: 'wm', name: '网民电影', urls: ['http://prinevillesda.org/api.php/provide/vod'] },
  { id: 'tk', name: '天空資源', urls: ['http://m3u8.tiankongapi.com/api.php/provide/vod/from/tkm3u8'] },
  { id: 'hwk', name: '海外看資源', urls: ['http://haiwaikan.com/api.php/provide/vod'] },
];

// 已知包含成人内容的站点直接排除
const EXCLUDED_SOURCE_NAMES = new Set(['森林资源', '奥斯卡资源网', '丝袜资源']);

// 额外配置中的动漫 / 成人站点不参与探测（即使进入也会因没有电视剧分类被跳过）
const SKIPPED_SOURCE_NAME_RE = /动漫|动画|漫画|伦理|情色|色情|写真|福利|擦边|成人|丝袜|探花/;

// 用户指定的聚合配置：包含大量公开采集接口地址，只取其中的电视剧内容
const ZY_CONFIG_URLS = [
  'https://raw.iqiq.io/2hacc/Video/main/zy.json',
  'https://raw.githubusercontent.com/2hacc/Video/main/zy.json',
  'https://cdn.jsdelivr.net/gh/2hacc/Video@main/zy.json',
  'https://api.github.com/repos/2hacc/Video/contents/zy.json?ref=main',
];

// 用户指定的 TVBox 多仓订阅：包含多个子仓配置链接，只在其中提取苹果 CMS JSON 接口
const MULTI_REPO_URLS = [
  'https://raw.githubusercontent.com/Lightconer/tvbox-ysc-config/main/output/多仓订阅.json',
  'https://cdn.jsdelivr.net/gh/Lightconer/tvbox-ysc-config@main/output/多仓订阅.json',
  'https://raw.iqiq.io/Lightconer/tvbox-ysc-config/main/output/多仓订阅.json',
];
const MULTI_REPO_MAX_LINKS = 16;
const MAX_ALTERNATES = 2;
const MAX_ALTERNATE_EPISODES = 40;

const MAX_SOURCES = 24;
const MAX_REGION_SHOWS = 100;
const MAX_CATALOG_SHOWS = 900;
const MAX_MOVIE_SHOWS = 300;
const MAX_EPISODES = 120;
const MAX_SYNOPSIS = 220;
const REGION_PAGE_SIZE = 20;
const OTHER_PAGE_SIZE = 15;
const PROBE_CONCURRENCY = 16;

// 非电视剧分类（电影/综艺/动漫/短剧/成人等）一律不采集
const BLOCKED_CLASS_RE =
  /伦理|三级|写真|福利|擦边|情色|色情|成人|动漫|综艺|电影|短剧|爽剧|解说|体育|赛事|预告|漫剧|演唱会|音乐|网红|直播|图片|明星|其他|纪录|记录/;

// 内容安全过滤：标题/标签/题材出现以下关键词直接丢弃
const BLOCKED_TEXT_RE =
  /伦理|三级|情色|色情|成人片|福利视频|写真|擦边|探花|约炮|约操|做爱|性爱|强奸|強姦|乱伦|人妻|中出|无码|有码|女优|淫乱|淫荡|裸露|丝袜|情趣|调教|情欲|porn|xxx|18禁/i;

// 非电视剧的节目形态（综艺/真人秀/游戏节目等）即使混在电视剧分类里也丢弃
const BLOCKED_MOOD_RE = /真人秀|脱口秀|综艺|晚会|演唱会|电子游戏|游戏竞技|体育|足球|篮球|纪录片|记录/;

const REGION_LABELS = { kr: '韩剧', cn: '国产剧', jp: '日剧' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 妖狐影视搜索接口（/api/v5/yingshi）：按关键词搜索资源站列表，再取详情里的 m3u8 选集
const YAOHUD_YINGSHI = {
  id: 'yhys',
  name: '妖狐影视',
  api: 'https://api.yaohud.cn/api/v5/yingshi',
  key: process.env.YAOHUD_API_KEY || 'uRedDLPCaHqLgMYazRe',
  sites: [1, 3, 4],
  queries: [
    '爱情',
    '家庭',
    '悬疑',
    '犯罪',
    '喜剧',
    '奇幻',
    '青春',
    '都市',
    '古装',
    '武侠',
    '韩剧',
    '日剧',
    '医疗',
    '职场',
    '年代',
    '谍战',
    '甜宠',
    '治愈',
    '校园',
    '刑侦',
  ],
  maxDetails: 36,
};

function buildYingshiUrl(params) {
  const url = new URL(YAOHUD_YINGSHI.api);
  url.searchParams.set('key', YAOHUD_YINGSHI.key);
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, String(value));
  });
  return url.toString();
}

async function fetchYingshiJson(params, timeoutMs = 12000) {
  const response = await fetch(buildYingshiUrl(params), {
    headers: { Accept: 'application/json, text/plain, */*', 'User-Agent': 'Mozilla/5.0 (peachy-tv feed builder)' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload || (payload.code !== 200 && payload.code !== 404)) {
    throw new Error(payload?.msg || '接口返回异常');
  }
  return payload;
}

async function collectFromYaohudYingshi() {
  const source = { id: YAOHUD_YINGSHI.id, name: YAOHUD_YINGSHI.name, url: YAOHUD_YINGSHI.api };
  const candidateMap = new Map();
  const perSite = new Map();

  // 源 4（无界视频）忽略关键词、固定返回最新列表，只请求一次；源 1 / 3 按关键词搜索
  const tasks = [];
  YAOHUD_YINGSHI.sites.forEach((site) => {
    const queries = site === 4 ? [YAOHUD_YINGSHI.queries[0]] : YAOHUD_YINGSHI.queries;
    queries.forEach((query) => tasks.push({ site, query }));
  });

  await runPool(
    tasks,
    async ({ site, query }) => {
      try {
        const payload = await fetchYingshiJson({ msg: query, source: site }, 10000);
        // 控制请求节奏，避免触发接口频率限制
        await sleep(320);
        const list = Array.isArray(payload?.data?.list) ? payload.data.list : [];
        let kept = 0;
        for (const item of list) {
          if (!isYaohudDramaItem(item)) continue;
          const n = Math.floor(Number(item.n));
          if (!Number.isFinite(n) || n <= 0) continue;
          const titleKey = normalizeTitle(item.name);
          if (!titleKey) continue;
          const key = `${site}:${titleKey}`;
          if (candidateMap.has(key)) continue;
          const countForSite = perSite.get(site) || 0;
          if (countForSite >= 18) break;
          candidateMap.set(key, { site, query, item, titleKey });
          perSite.set(site, countForSite + 1);
          kept += 1;
        }
        if (kept > 0) {
          console.log(`[fetch-feed] ${YAOHUD_YINGSHI.name} 站点${site}「${query}」入选 ${kept} 条候选`);
        }
      } catch (error) {
        console.warn(
          `[fetch-feed] ${YAOHUD_YINGSHI.name} 站点${site}「${query}」搜索失败：${error?.name || error?.message || error}`,
        );
      }
    },
    2,
  );

  const candidates = Array.from(candidateMap.values()).slice(0, YAOHUD_YINGSHI.maxDetails);
  const out = { kr: [], cn: [], jp: [], other: [] };
  let detailCount = 0;

  await runPool(
    candidates,
    async ({ site, query, item }) => {
      try {
        let payload = await fetchYingshiJson({ msg: query, source: site, n: item.n }, 12000);
        let detail = payload?.data;
        if (payload?.code !== 200 || !detail || !Array.isArray(detail.episodes) || detail.episodes.length === 0) {
          // 详情序号与列表关键词不一致时，改用条目标题搜索第一条详情
          payload = await fetchYingshiJson({ msg: item.name, source: site, n: 1 }, 12000);
          detail = payload?.data;
        }
        await sleep(180);
        if (payload?.code !== 200 || !detail) return;
        const title = String(detail.name ?? '').trim();
        if (!title || normalizeTitle(title) !== normalizeTitle(item.name)) return;
        const show = parseYaohudYingshiDetail(detail, source);
        if (!show) return;
        const slim = slimShow(show);
        if (!slim) return;
        const bucket = ['kr', 'cn', 'jp'].includes(slim.region) ? slim.region : 'other';
        out[bucket].push(slim);
        detailCount += 1;
      } catch (error) {
        console.warn(
          `[fetch-feed] ${YAOHUD_YINGSHI.name} 详情获取失败（站点${site} ${item.name}）：${error?.name || error?.message || error}`,
        );
      }
    },
    4,
  );

  console.log(
    `[fetch-feed] ${YAOHUD_YINGSHI.name} 候选 ${candidates.length} 条，成功解析详情 ${detailCount} 条（韩剧 ${out.kr.length} / 国产剧 ${out.cn.length} / 日剧 ${out.jp.length} / 其他 ${out.other.length}）`,
  );
  return {
    id: YAOHUD_YINGSHI.id,
    name: YAOHUD_YINGSHI.name,
    base: YAOHUD_YINGSHI.api,
    out,
  };
}

function expandUrls(def) {
  const urls = [];
  def.urls.forEach((raw) => {
    const url = String(raw || '').trim();
    if (!url) return;
    // 优先尝试 https，失败后再回退到原始 http 地址
    const candidates = url.startsWith('http://') ? [url.replace('http://', 'https://'), url] : [url];
    candidates.forEach((candidate) => {
      if (candidate && !urls.includes(candidate)) urls.push(candidate);
    });
  });
  return urls;
}

function normalizeApiKey(raw) {
  try {
    const url = new URL(String(raw || '').trim());
    const key = `${url.hostname.replace(/^www\./i, '').toLowerCase()}${url.pathname.replace(/\/+$/, '').toLowerCase()}`;
    // 同一接口常带 /from/xxx 输出后缀，视为同一片源
    return key.replace(/\/from\/[^/]+$/, '');
  } catch {
    return '';
  }
}

// 清理多仓站点名称中的表情与分隔符，得到简洁的中文片源名
function cleanSiteName(raw) {
  const tokens = String(raw ?? '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
    .split(/[┃|｜·•\s]+/)
    .map((token) => token.replace(/[【】\[\]（）()]/g, '').trim())
    .filter((token) => token && token !== '影视' && token !== '直连' && token !== '切');
  return tokens.join('') || String(raw ?? '').trim();
}

// 把带代理前缀的 raw.githubusercontent 链接还原成直连 / 镜像候选地址
function expandRepoUrl(raw) {
  const value = String(raw || '').trim();
  if (!/^https?:\/\//i.test(value)) return [];
  const candidates = [];
  const add = (url) => {
    if (url && !candidates.includes(url)) candidates.push(url);
  };
  let inner = value;
  [
    /^https?:\/\/gh-proxy\.(?:org|com)\//i,
    /^https?:\/\/ghproxy\.cn\//i,
    /^https?:\/\/github\.moeyy\.xyz\//i,
    /^https?:\/\/gh\.jasonzeng\.dev\//i,
  ].forEach((pattern) => {
    inner = inner.replace(pattern, '');
  });
  add(value);
  add(inner);
  const github = inner.match(/^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i);
  if (github) {
    const [, owner, repo, branch, rest] = github;
    add(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${rest}`);
    add(`https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${rest}`);
    add(`https://raw.iqiq.io/${owner}/${repo}/${branch}/${rest}`);
  }
  return candidates;
}

async function fetchRepoConfig(rawUrl) {
  for (const url of expandRepoUrl(rawUrl)) {
    try {
      const payload = await requestJson(url, {
        timeoutMs: 9000,
        attempts: 1,
        headers: { Accept: 'application/json, text/plain, */*' },
      });
      return payload && typeof payload === 'object' ? payload : null;
    } catch {
      // 换下一个镜像地址重试
    }
  }
  return null;
}

async function fetchMultiRepoSites() {
  let subscription = null;
  for (const url of MULTI_REPO_URLS) {
    try {
      const payload = await requestJson(url, {
        timeoutMs: 10000,
        attempts: 1,
        headers: { Accept: 'application/json, text/plain, */*' },
      });
      if (payload && Array.isArray(payload.urls) && payload.urls.length > 0) {
        subscription = payload;
        console.log(`[fetch-feed] 已读取多仓订阅 ${url}（${payload.urls.length} 个子仓）`);
        break;
      }
    } catch (error) {
      console.warn(`[fetch-feed] 多仓订阅 ${url} 读取失败：${error?.cause?.code || error?.message || error}`);
    }
  }
  if (!subscription) return [];

  const links = subscription.urls
    .map((entry) => (typeof entry === 'string' ? entry : entry?.url))
    .filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url.trim()))
    .slice(0, MULTI_REPO_MAX_LINKS);
  const configs = await Promise.all(links.map((url) => fetchRepoConfig(url)));
  const sites = [];
  configs.forEach((payload, index) => {
    if (!payload || !Array.isArray(payload.sites)) return;
    payload.sites.forEach((site) => {
      if (site && Array.isArray(site.api)) return; // 多线路数组暂不处理
      if (site && typeof site === 'object') {
        sites.push({ ...site, group: site.group || '多仓订阅', _repo: index });
      }
    });
  });
  console.log(`[fetch-feed] 多仓订阅子配置共读取 ${sites.length} 个站点`);
  return sites;
}

// 把配置中的接口地址（多为 /at/xml 输出格式）转换为可直接返回 JSON 的苹果 CMS 地址
function toJsonApiUrls(raw) {
  const value = String(raw ?? '').trim();
  if (!value || !/^https?:\/\//i.test(value)) return [];
  let url;
  try {
    url = new URL(value);
  } catch {
    return [];
  }
  if (!url.hostname || url.hostname.endsWith('.')) return [];
  const originalPath = url.pathname;
  const jsonPath = originalPath.replace(/\/at\/(xml|json)\/?$/i, '/');
  if (!/(\.php|\/vod|\/api\/|\/inc\/|\/provide\/)/i.test(jsonPath)) return [];
  url.search = '';
  url.hash = '';
  const candidates = [];
  const push = (pathname) => {
    const copy = new URL(url.toString());
    copy.pathname = pathname;
    const text = copy.toString();
    if (!candidates.includes(text)) candidates.push(text);
  };
  push(jsonPath);
  // 少数接口直接以 /xml 结尾，尝试对应的 /json 与无后缀 JSON 路由
  if (/\/xml\/?$/i.test(jsonPath) && jsonPath === originalPath) {
    push(jsonPath.replace(/\/xml\/?$/i, '/json'));
    push(jsonPath.replace(/\/xml\/?$/i, '/'));
  }
  return candidates;
}

async function fetchZyConfig() {
  for (const url of ZY_CONFIG_URLS) {
    try {
      const payload = await requestJson(url, {
        timeoutMs: 10000,
        attempts: 1,
        headers: { Accept: 'application/vnd.github.raw+json, application/json, text/plain, */*' },
      });
      const sites = payload?.sites?.data;
      if (Array.isArray(sites) && sites.length > 0) {
        console.log(`[fetch-feed] 已读取聚合配置 ${url}（${sites.length} 个站点）`);
        return sites;
      }
    } catch (error) {
      console.warn(`[fetch-feed] 聚合配置 ${url} 读取失败：${error?.cause?.code || error?.message || error}`);
    }
  }
  return [];
}

function buildExtraDefinitions(sites, existingDefs) {
  const names = new Set(existingDefs.map((def) => def.name));
  const keys = new Set();
  existingDefs.forEach((def) => {
    expandUrls(def).forEach((url) => {
      const key = normalizeApiKey(url.replace(/\/at\/(xml|json)\/?$/i, '/'));
      if (key) keys.add(key);
    });
  });
  const defs = [];
  sites.forEach((site, index) => {
    if (!site || site.isActive === false) return;
    if (site.type != null && Number(site.type) !== 1) return;
    const rawName = String(site.name ?? site.key ?? '').trim();
    const name = site.group === '多仓订阅' ? cleanSiteName(rawName) : rawName;
    if (!name || names.has(name)) return;
    if (EXCLUDED_SOURCE_NAMES.has(name) || SKIPPED_SOURCE_NAME_RE.test(name)) return;
    const urls = toJsonApiUrls(site.api);
    if (urls.length === 0) return;
    const key = normalizeApiKey(urls[0]);
    if (!key || keys.has(key)) return;
    keys.add(key);
    names.add(name);
    defs.push({ id: `zy${index + 1}`, name, urls, group: site.group || '' });
  });
  return defs;
}

function buildQuery(base, params) {
  const url = new URL(base);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });
  return url.toString();
}

async function requestJson(url, { timeoutMs = 8000, attempts = 1, headers = {} } = {}) {
  let lastError = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json, text/plain, */*',
          'User-Agent': 'Mozilla/5.0 (peachy-tv feed builder)',
          ...headers,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = (await response.text()).replace(/^\uFEFF/, '').trim();
      if (!text.startsWith('{')) throw new Error(`返回内容不是 JSON`);
      return JSON.parse(text);
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(600);
    }
  }
  throw lastError || new Error('请求失败');
}

async function runPool(items, worker, concurrency = 8) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

function classifyClasses(classes) {
  const list = (Array.isArray(classes) ? classes : [])
    .map((item) => ({
      id: Number(item?.type_id),
      name: String(item?.type_name ?? '').trim(),
    }))
    .filter((item) => Number.isFinite(item.id) && item.name && !BLOCKED_CLASS_RE.test(item.name));

  const pick = (pattern, exclude, limit = 2) =>
    Array.from(
      new Set(
        list
          .filter((item) => pattern.test(item.name) && !(exclude && exclude.test(item.name)))
          .map((item) => item.id),
      ),
    ).slice(0, limit);

  return {
    cn: pick(/国产剧|大陆剧|内地剧/),
    kr: pick(/韩国剧|韩剧/, /日韩/),
    jp: pick(/日本剧|日剧/, /日韩/),
    krjp: pick(/日韩剧/),
    other: pick(
      /欧美剧|美剧|美国剧|英国剧|港台剧|香港剧|港剧|台湾剧|台剧|泰国剧|泰剧|马泰剧|海外剧|新加坡剧/,
      /日韩/,
    ),
    movie: pick(
      /^(动作片|喜剧片|爱情片|科幻片|恐怖片|惊悚片|犯罪片|战争片|剧情片|悬疑片|古装片|历史片|武侠片|传记片|音乐片|动画片|儿童片|灾难片|冒险片|奇幻片|家庭片|歌舞片)$/,
      undefined,
      4,
    ),
  };
}

function hasDramaClasses(classMap) {
  return (classMap.cn.length + classMap.kr.length + classMap.jp.length + classMap.krjp.length) > 0;
}

async function probeSource(def) {
  let lastError = '';
  for (const base of expandUrls(def)) {
    try {
      const payload = await requestJson(buildQuery(base, { ac: 'list', pg: 1 }), {
        timeoutMs: 6500,
        attempts: 1,
      });
      if (!payload || !Array.isArray(payload.list) || !Array.isArray(payload.class)) {
        lastError = '返回格式不是苹果CMS片单';
        continue;
      }
      const classMap = classifyClasses(payload.class);
      if (!hasDramaClasses(classMap)) {
        lastError = '没有电视剧分类';
        continue;
      }
      return { ok: true, base, classMap };
    } catch (error) {
      lastError = error?.cause?.code || error?.name || error?.message || '请求失败';
    }
  }
  return { ok: false, error: lastError };
}

function trimText(value, max) {
  const text = String(value ?? '').trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function chineseNumberToArabic(text) {
  const digits = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (text === '十') return 10;
  if (!text.includes('十')) return digits[text] ?? 0;
  const [tens, ones] = text.split('十');
  const tensValue = tens ? digits[tens] ?? 0 : 1;
  const onesValue = ones ? digits[ones] ?? 0 : 0;
  return tensValue * 10 + onesValue;
}

function normalizeTitle(title) {
  let text = String(title ?? '')
    .replace(/\s+/g, '')
    .replace(/[：:·\-—]/g, '')
    .toLowerCase();
  // 统一「第二季」与「第2季」的写法
  text = text.replace(/第([一二三四五六七八九十]+)季/g, (match, num) => {
    const value = chineseNumberToArabic(num);
    return value > 0 ? `第${value}季` : match;
  });
  // 去掉标题末尾的年份后缀（如「爱情来了2026」与「爱情来了」视为同一部剧）
  const withoutYear = text.replace(/(?:19|20)\d{2}$/, '');
  if (withoutYear) text = withoutYear;
  return text;
}

function upgradeToHttps(url) {
  const value = String(url ?? '').trim();
  if (value.startsWith('https://')) return value;
  if (value.startsWith('http://')) return `https://${value.slice(7)}`;
  return '';
}

function isBlockedShow(show) {
  const text = [show.title, show.regionLabel, ...(show.tags ?? []), ...(show.moods ?? [])].join(' ');
  if (BLOCKED_TEXT_RE.test(text)) return true;
  return (show.moods ?? []).some((mood) => BLOCKED_MOOD_RE.test(String(mood)));
}

function slimShow(show) {
  if (isBlockedShow(show)) return null;
  const episodes = [];
  (Array.isArray(show.episodes) ? show.episodes : []).forEach((episode) => {
    if (episodes.length >= MAX_EPISODES) return;
    const url = upgradeToHttps(episode?.url);
    if (!url || !/\.m3u8/i.test(url)) return;
    episodes.push({ name: episode.name || '', url });
  });
  if (episodes.length === 0) return null;
  const poster = upgradeToHttps(show.remotePoster);
  return {
    id: show.id,
    title: show.title,
    subtitle: show.subtitle,
    region: show.region,
    regionLabel: show.regionLabel,
    tags: show.tags,
    moods: show.moods?.length ? show.moods : [show.sourceName || '量子资源'],
    year: show.year,
    episodesCount: episodes.length,
    rating: show.rating,
    synopsis: trimText(show.synopsis, MAX_SYNOPSIS),
    source: show.source,
    sourceName: show.sourceName,
    remotePoster: poster || undefined,
    episodes,
  };
}

const DRAMA_REGION_LABELS = new Set(['国产剧', '韩剧', '日剧', '美剧', '英剧', '其他']);

// 电影条目使用固定的「电影」地区标签，并保留题材标签供电影页筛选
function toMovieShow(show) {
  if (!show) return null;
  const genreTags = (show.tags || []).filter((tag) => !DRAMA_REGION_LABELS.has(tag));
  return {
    ...show,
    region: 'movie',
    regionLabel: '电影',
    tags: ['电影', ...genreTags],
  };
}

function matchesRegionBucket(show, key) {
  const label = REGION_LABELS[key];
  const hasLabel = show.regionLabel === label || (show.tags ?? []).includes(label);
  // 剧集已归属韩/国/日剧时，必须与目标地区一致，避免多标签剧集串到其他地区列表
  if (['kr', 'cn', 'jp'].includes(show.region)) return show.region === key && hasLabel;
  return hasLabel;
}

async function collectFromSource(def, probed) {
  const { base, classMap } = probed;
  const source = { id: def.id, name: def.name, url: base, kind: 'cms', enabled: true };
  const payloadCache = new Map();

  const loadType = async (typeId) => {
    if (payloadCache.has(typeId)) return payloadCache.get(typeId);
    const payload = await requestJson(
      buildQuery(base, { ac: 'detail', t: typeId, pg: 1, pagesize: REGION_PAGE_SIZE }),
      { timeoutMs: 12000, attempts: 2 },
    );
    const shows = payload && Array.isArray(payload.list) ? parseCmsPayload(payload, source) : [];
    payloadCache.set(typeId, shows);
    await sleep(150);
    return shows;
  };

  const out = { kr: [], cn: [], jp: [], other: [] };
  const movieOut = [];

  try {
    for (const key of ['kr', 'cn', 'jp']) {
      const typeIds = [...(classMap[key] || [])];
      const sharedIds = key === 'cn' ? [] : classMap.krjp || [];
      for (const typeId of typeIds) {
        const shows = await loadType(typeId);
        shows.forEach((show) => {
          if (matchesRegionBucket(show, key)) out[key].push(show);
        });
      }
      for (const typeId of sharedIds) {
        const shows = await loadType(typeId);
        shows.forEach((show) => {
          if (show.region === key) out[key].push(show);
        });
      }
    }

    for (const typeId of (classMap.other || []).slice(0, 3)) {
      const shows = await requestJson(
        buildQuery(base, { ac: 'detail', t: typeId, pg: 1, pagesize: OTHER_PAGE_SIZE }),
        { timeoutMs: 12000, attempts: 2 },
      )
        .then((payload) => (payload && Array.isArray(payload.list) ? parseCmsPayload(payload, source) : []))
        .catch(() => []);
      shows.forEach((show) => out.other.push(show));
      await sleep(150);
    }

    for (const typeId of classMap.movie || []) {
      const payload = await requestJson(
        buildQuery(base, { ac: 'detail', t: typeId, pg: 1, pagesize: 20 }),
        { timeoutMs: 12000, attempts: 2 },
      ).catch(() => null);
      const shows = payload && Array.isArray(payload.list) ? parseCmsPayload(payload, source) : [];
      shows.forEach((show) => movieOut.push(show));
      await sleep(150);
    }
  } catch (error) {
    console.warn(`[fetch-feed] ${def.name} 部分分类获取失败：${error?.message || error}`);
  }

  return {
    id: def.id,
    name: def.name,
    base,
    out: {
      kr: out.kr.map(slimShow).filter(Boolean),
      cn: out.cn.map(slimShow).filter(Boolean),
      jp: out.jp.map(slimShow).filter(Boolean),
      other: out.other.map(slimShow).filter(Boolean),
    },
    movies: movieOut.map(slimShow).filter(Boolean).map(toMovieShow),
  };
}

async function main() {
  if (process.argv.includes('--yingshi-only')) {
    const result = await collectFromYaohudYingshi();
    const summary = Object.fromEntries(
      Object.entries(result.out).map(([key, list]) => [key, list.map((show) => `${show.title}（${show.sourceName}·${show.episodes.length}集）`)]),
    );
    console.log('[fetch-feed] 仅采集妖狐影视：', JSON.stringify(summary, null, 1).slice(0, 4000));
    return;
  }
  const existing = fs.existsSync(OUTPUT_FILE) ? fs.readFileSync(OUTPUT_FILE, 'utf8') : '';
  const baseDefinitions = SOURCE_DEFINITIONS.filter((def) => !EXCLUDED_SOURCE_NAMES.has(def.name));
  const zySites = await fetchZyConfig();
  const multiSites = await fetchMultiRepoSites();
  const extraDefinitions = buildExtraDefinitions([...zySites, ...multiSites], baseDefinitions);
  const definitions = [...baseDefinitions, ...extraDefinitions];
  console.log(
    `[fetch-feed] 开始探测 ${definitions.length} 个电视剧接口（内置 ${baseDefinitions.length} 个 + 聚合配置 ${extraDefinitions.length} 个，其中多仓 ${multiSites.length} 个站点）…`,
  );

  const probes = await runPool(
    definitions,
    async (def) => ({ def, result: await probeSource(def) }),
    PROBE_CONCURRENCY,
  );
  const healthy = probes.filter((entry) => entry.result.ok);
  probes
    .filter((entry) => !entry.result.ok)
    .forEach((entry) => console.warn(`[fetch-feed] ${entry.def.name} 不可用：${entry.result.error}`));
  console.log(
    `[fetch-feed] 可用接口 ${healthy.length} 个：${healthy.map((entry) => entry.def.name).join('、') || '无'}`,
  );

  if (healthy.length === 0) {
    if (existing) {
      console.warn('[fetch-feed] 没有可用接口，保留仓库内已有快照');
      return;
    }
    throw new Error('没有可用的电视剧接口，且仓库内没有历史快照');
  }

  const selected = healthy.slice(0, MAX_SOURCES);
  const collected = await runPool(
    selected,
    (entry) => collectFromSource(entry.def, entry.result),
    Math.min(8, selected.length),
  );

  // 追加妖狐影视接口（/api/v5/yingshi）的电视剧内容
  try {
    const yingshiResult = await collectFromYaohudYingshi();
    if (yingshiResult && Object.values(yingshiResult.out).some((list) => list.length > 0)) {
      collected.push(yingshiResult);
    } else {
      console.warn('[fetch-feed] 妖狐影视接口本次没有返回可用的电视剧');
    }
  } catch (error) {
    console.warn(`[fetch-feed] 妖狐影视接口采集失败：${error?.message || error}`);
  }

  const regions = { kr: [], cn: [], jp: [] };
  const regionTitleSets = { kr: new Set(), cn: new Set(), jp: new Set() };
  const catalog = [];
  const catalogByTitle = new Map();
  const sourceStats = [];
  const movieCatalog = [];
  const movieByTitle = new Map();
  const movieSourceStats = [];

  const attachAlternate = (target, show) => {
    if (!target || show.source === target.source) return false;
    const list = Array.isArray(target.alternates) ? target.alternates : [];
    if (list.length >= MAX_ALTERNATES) return false;
    const firstUrl = show.episodes?.[0]?.url;
    if (
      list.some(
        (alt) =>
          alt.source === show.source ||
          (firstUrl && Array.isArray(alt.episodes) && alt.episodes.some((ep) => ep.url === firstUrl)),
      )
    ) {
      return false;
    }
    const episodes = (Array.isArray(show.episodes) ? show.episodes : [])
      .filter((episode) => episode?.url && /^https:\/\/.+\.m3u8(\?|#|$)/i.test(episode.url))
      .slice(0, MAX_ALTERNATE_EPISODES)
      .map((episode) => ({ name: episode.name || '', url: episode.url }));
    if (episodes.length === 0) return false;
    target.alternates = [...list, { source: show.source, sourceName: show.sourceName, episodes }];
    return true;
  };

  // 同一部剧在多个接口出现时，保留首个作为主线路，其余来源的选集挂到 alternates 作为备用线路
  const registerShow = (show) => {
    const titleKey = normalizeTitle(show.title);
    if (!titleKey) return { entry: null, added: false };
    const existing = catalogByTitle.get(titleKey);
    if (existing) {
      if (attachAlternate(existing, show)) return { entry: existing, added: false, attached: true };
      return { entry: existing, added: false };
    }
    if (catalog.length >= MAX_CATALOG_SHOWS) return { entry: null, added: false };
    catalogByTitle.set(titleKey, show);
    catalog.push(show);
    return { entry: show, added: true };
  };

  collected.forEach((result) => {
    let contributed = 0;
    ['kr', 'cn', 'jp'].forEach((key) => {
      result.out[key].forEach((show) => {
        const titleKey = normalizeTitle(show.title);
        if (!titleKey) return;
        const existing = catalogByTitle.get(titleKey);
        if (existing) {
          if (attachAlternate(existing, show)) contributed += 1;
          return;
        }
        if (regionTitleSets[key].has(titleKey) || regions[key].length >= MAX_REGION_SHOWS) return;
        // 只有真正进入总片库的剧集才加入地区列表，保证地区列表始终是片库的子集
        const registered = registerShow(show);
        if (!registered.added) return;
        regionTitleSets[key].add(titleKey);
        regions[key].push(registered.entry);
        contributed += 1;
      });
    });
    result.out.other.forEach((show) => {
      const registered = registerShow(show);
      if (registered.added || registered.attached) contributed += 1;
    });
    let movieContributed = 0;
    (result.movies || []).forEach((movie) => {
      const titleKey = normalizeTitle(movie.title);
      if (!titleKey) return;
      const existingMovie = movieByTitle.get(titleKey);
      if (existingMovie) {
        if (attachAlternate(existingMovie, movie)) movieContributed += 1;
        return;
      }
      if (movieCatalog.length >= MAX_MOVIE_SHOWS) return;
      movieByTitle.set(titleKey, movie);
      movieCatalog.push(movie);
      movieContributed += 1;
    });
    if (movieContributed > 0) {
      movieSourceStats.push({
        id: result.id,
        name: result.name,
        api: result.base,
        count: movieContributed,
      });
      console.log(`[fetch-feed] ${result.name}：电影入选 ${movieContributed} 部`);
    }
    if (contributed > 0) {
      sourceStats.push({
        id: result.id,
        name: result.name,
        api: result.base,
        count: contributed,
      });
      console.log(
        `[fetch-feed] ${result.name}：韩剧 ${result.out.kr.length} / 国产剧 ${result.out.cn.length} / 日剧 ${result.out.jp.length} / 其他剧集 ${result.out.other.length}，入选 ${contributed} 部`,
      );
    }
  });

  // 如果某个地区没有单独内容，用全部分类中同地区的剧集补齐
  ['kr', 'cn', 'jp'].forEach((key) => {
    if (regions[key].length > 0) return;
    regions[key] = catalog
      .filter((show) => matchesRegionBucket(show, key))
      .slice(0, MAX_REGION_SHOWS);
  });

  const regionTotal = Object.values(regions).reduce((sum, list) => sum + list.length, 0);
  if (regionTotal === 0 || catalog.length === 0) {
    if (existing) {
      console.warn('[fetch-feed] 没有获取到电视剧内容，保留仓库内已有快照');
      return;
    }
    throw new Error('没有获取到任何电视剧内容');
  }

  const feed = {
    source: sourceStats[0]?.name || '量子资源',
    api: sourceStats[0]?.api || '',
    sources: sourceStats,
    updatedAt: new Date().toISOString(),
    counts: {
      kr: regions.kr.length,
      cn: regions.cn.length,
      jp: regions.jp.length,
      catalog: catalog.length,
    },
    regions,
    catalog,
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(feed));
  const sizeKb = (fs.statSync(OUTPUT_FILE).size / 1024).toFixed(0);
  console.log(
    `[fetch-feed] 快照已生成：韩剧 ${regions.kr.length} / 国产剧 ${regions.cn.length} / 日剧 ${regions.jp.length} / 全部电视剧 ${catalog.length} 部，聚合 ${sourceStats.length} 个接口，共 ${sizeKb} KB`,
  );

  if (movieCatalog.length > 0) {
    const movieFeed = {
      source: '多源电影',
      updatedAt: new Date().toISOString(),
      sources: movieSourceStats,
      counts: { movies: movieCatalog.length },
      movies: movieCatalog,
    };
    fs.mkdirSync(MOVIE_OUTPUT_DIR, { recursive: true });
    fs.writeFileSync(MOVIE_OUTPUT_FILE, JSON.stringify(movieFeed));
    const movieSizeKb = (fs.statSync(MOVIE_OUTPUT_FILE).size / 1024).toFixed(0);
    console.log(
      `[fetch-feed] 电影快照已生成：${movieCatalog.length} 部电影，聚合 ${movieSourceStats.length} 个接口，共 ${movieSizeKb} KB`,
    );
  } else {
    console.warn('[fetch-feed] 本次没有采集到电影，保留仓库内已有电影快照');
  }
}

main().catch((error) => {
  console.error(`[fetch-feed] 生成快照失败：${error?.message || error}`);
  process.exitCode = 1;
});
