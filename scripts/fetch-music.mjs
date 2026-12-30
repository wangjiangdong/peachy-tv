import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HOT_CHART_QUERIES,
  HOT_CHART_QUERY,
  MUSIC_TAGS,
  TOP_CHART_LIMIT,
  YAOHUD_API_KEY,
  YAOHUD_ENDPOINTS,
  fetchHotChart,
  fetchMusicList,
} from '../src/lib/music.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = path.join(ROOT, 'public', 'live-music');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'music.json');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 只保留快照需要的字段，避免体积膨胀
function slimTrack(track) {
  return {
    id: track.id,
    source: track.source,
    query: track.query,
    index: track.index,
    title: track.title,
    artist: track.artist,
    album: track.album || '',
    artwork: track.artwork || '',
    artworkAlt: track.artworkAlt || '',
    tags: Array.isArray(track.tags) ? track.tags.slice(0, 4) : [],
    genreId: track.genreId,
    duration: Number(track.duration) || 0,
    ...(Number(track.rank) > 0 ? { rank: Math.floor(Number(track.rank)) } : {}),
  };
}

function dedupeTracks(tracks, limit) {
  const seen = new Set();
  const result = [];
  tracks.forEach((track) => {
    if (!track || seen.has(track.id) || result.length >= limit) return;
    seen.add(track.id);
    result.push(slimTrack(track));
  });
  return result;
}

async function main() {
  const options = {
    fetchImpl: globalThis.fetch,
    key: process.env.YAOHUD_API_KEY || YAOHUD_API_KEY,
    attempts: 3,
    timeout: 20000,
  };
  const existing = fs.existsSync(OUTPUT_FILE) ? fs.readFileSync(OUTPUT_FILE, 'utf8') : '';

  // 1. 热歌榜：依次请求酷狗与 Tidal 的多个榜单并交错合并，去重后保留前 50 名
  let hotChart = [];
  let hotChartSources = { kg: false, tidal: false, wy: false };
  try {
    const result = await fetchHotChart({
      ...options,
      queries: HOT_CHART_QUERIES,
      limit: TOP_CHART_LIMIT,
    });
    hotChart = dedupeTracks(result.tracks || [], TOP_CHART_LIMIT);
    hotChartSources = {
      kg: Boolean(result.sources?.kg),
      tidal: Boolean(result.sources?.tidal),
      wy: Boolean(result.sources?.wy),
    };
    console.log(
      `[fetch-music] 热歌榜已刷新 ${hotChart.length} 首（酷狗 ${hotChartSources.kg ? '可用' : '不可用'} / Tidal ${hotChartSources.tidal ? '可用' : '不可用'} / 网易云 ${hotChartSources.wy ? '可用' : '不可用'}）`,
    );
  } catch (error) {
    console.warn(`[fetch-music] 热歌榜刷新失败：${error?.message || error}`);
  }

  // 2. 标签歌曲池：按 13 个音乐标签依次从酷狗获取（失败或无结果时尝试 Tidal）
  const tagPools = {};
  for (const tag of Object.values(MUSIC_TAGS)) {
    try {
      let list = await fetchMusicList('kg', tag.query, options);
      if (!list.length) list = await fetchMusicList('tidal', tag.query, options);
      const pool = dedupeTracks(list, 12);
      if (pool.length) {
        tagPools[tag.id] = pool;
        console.log(`[fetch-music] 标签「${tag.label}」刷新 ${pool.length} 首`);
      } else {
        console.warn(`[fetch-music] 标签「${tag.label}」本次没有获取到歌曲`);
      }
    } catch (error) {
      console.warn(`[fetch-music] 标签「${tag.label}」刷新失败：${error?.message || error}`);
    }
    await sleep(450);
  }

  if (!hotChart.length && Object.keys(tagPools).length === 0) {
    if (existing) {
      console.warn('[fetch-music] 本次没有获取到任何音乐数据，保留仓库内已有快照');
      return;
    }
    throw new Error('音乐接口不可用，且仓库内没有历史快照');
  }

  const snapshot = {
    updatedAt: new Date().toISOString(),
    hotChartQuery: HOT_CHART_QUERY,
    endpoints: YAOHUD_ENDPOINTS,
    hotChart,
    hotChartSources,
    tagPools,
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(snapshot));
  const sizeKb = (fs.statSync(OUTPUT_FILE).size / 1024).toFixed(0);
  console.log(
    `[fetch-music] 快照已生成：热歌榜 ${hotChart.length} 首 / 标签 ${Object.keys(tagPools).length} 个 / 共 ${sizeKb} KB`,
  );
}

main().catch((error) => {
  console.error(`[fetch-music] 生成音乐快照失败：${error?.message || error}`);
  process.exitCode = 1;
});
