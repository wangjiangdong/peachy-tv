import { beforeEach, describe, expect, it } from 'vitest';
import {
  ALL_OUTFITS,
  HAIR_STYLES,
  OUTFITS,
  SPECIAL_OUTFITS,
  getHair,
  getOutfit,
} from '../src/data/companion';
import {
  DEFAULT_DIALECT_ID,
  DIALECTS,
  getDialect,
  getDialectLines,
  pickDialectLine,
} from '../src/data/dialects';
import {
  DEFAULT_RECOMMEND_TAGS,
  HOT_CHART_PAGES,
  HOT_CHART_QUERIES,
  HOT_CHART_QUERY,
  MUSIC_FEED_FILE,
  MUSIC_GENRES,
  MUSIC_TAGS,
  PLAYER_TRACKS,
  QUICK_SEARCHES,
  SYNTH_DURATION,
  TOP_CHART_LIMIT,
  YAOHUD_API_KEY,
  YAOHUD_ENDPOINTS,
  buildYaohudUrl,
  classifyMusic,
  createSynthPlayer,
  deriveMusicTags,
  fetchHotChart,
  fetchMusicList,
  fetchRecommendations,
  formatMusicTime,
  getGenre,
  getMusicTag,
  hotChartTrackKey,
  loadMusicSnapshot,
  mergeRecentlyPlayed,
  normalizeMusicSnapshot,
  normalizeYaohudTrack,
  pickRecommendTagIds,
  pickSnapshotRecommendations,
  resolveTrackPlayUrl,
  toggleFavoriteTrack,
} from '../src/lib/music';
import {
  RECORD_DB_NAME,
  RECORD_DB_VERSION,
  RECORD_FALLBACK_KEY,
  RECORD_STORE_NAME,
  buildExportFilename,
  buildRecordEntry,
  buildRecordsExport,
  clearRecords,
  deleteRecord,
  exportRecordsAsJson,
  exportRecordsAsText,
  listRecords,
  sanitizeRecordEntry,
  saveRecord,
  updateRecord,
} from '../src/lib/recordDb';
import { isSpeechSupported, speakDialectText, stopSpeaking } from '../src/lib/speech';
import { STORAGE_KEYS } from '../src/lib/theme';

describe('ZWL：入口页卡通素材', () => {
  it('保留多种发型与服装，天使娘 / 恶魔娘有专属礼服', () => {
    expect(HAIR_STYLES.length).toBeGreaterThanOrEqual(6);
    expect(OUTFITS.length).toBeGreaterThanOrEqual(6);
    expect(SPECIAL_OUTFITS.map((item) => item.id)).toEqual(['angelGown', 'demonGown']);
    expect(ALL_OUTFITS.length).toBe(OUTFITS.length + SPECIAL_OUTFITS.length);
  });

  it('查询工具在非法 id 时安全兜底', () => {
    expect(getHair('missing').id).toBe(HAIR_STYLES[0].id);
    expect(getHair('curly').name).toBeTruthy();
    expect(getOutfit('missing').id).toBe(OUTFITS[0].id);
    expect(getOutfit('angelGown').desc).toContain('温柔治愈');
    expect(getOutfit('demonGown').desc).toContain('火力全开');
    expect(getOutfit('demonGown').id).toBe('demonGown');
  });

  it('本地存储键保留记录迁移键与音乐音量键，不再保存游戏 / 邮件键', () => {
    expect(STORAGE_KEYS.music).toBe('peachy.v1.music');
    expect(STORAGE_KEYS.records).toBe('peachy.v1.records');
    expect(STORAGE_KEYS.mail).toBeUndefined();
    expect(STORAGE_KEYS.game).toBeUndefined();
  });
});

describe('ZWL：方言安慰与骂人语料', () => {
  it('提供 11 种方言（含重庆话），每种方言至少 200 条，四川话和重庆话各 600 条', () => {
    expect(DIALECTS).toHaveLength(11);
    expect(DEFAULT_DIALECT_ID).toBe(DIALECTS[0].id);
    expect(new Set(DIALECTS.map((item) => item.id)).size).toBe(11);
    expect(new Set(DIALECTS.map((item) => item.name)).size).toBe(11);
    expect(DIALECTS.map((item) => item.name)).toEqual(
      expect.arrayContaining(['四川话', '重庆话', '东北话', '广东话', '河南话', '陕西话', '天津话', '上海话', '湖南话', '北京话', '山东话']),
    );
    const chongqing = DIALECTS.find((item) => item.id === 'chongqing');
    expect(chongqing).toMatchObject({ name: '重庆话' });
    const bigIds = new Set(['sichuan', 'chongqing']);
    DIALECTS.forEach((dialect) => {
      expect(dialect.name).toBeTruthy();
      expect(dialect.region).toBeTruthy();
      expect(dialect.hint).toBeTruthy();
      expect(dialect.color).toMatch(/^#[0-9a-f]{6}$/i);
      const isBig = bigIds.has(dialect.id);
      expect(dialect.soft).toHaveLength(isBig ? 300 : 100);
      expect(dialect.sharp).toHaveLength(isBig ? 300 : 100);
      const total = dialect.soft.length + dialect.sharp.length;
      expect(total).toBe(isBig ? 600 : 200);
      expect(total).toBeGreaterThanOrEqual(isBig ? 600 : 200);
      expect(new Set(dialect.soft).size).toBe(dialect.soft.length);
      expect(new Set(dialect.sharp).size).toBe(dialect.sharp.length);
      // 天使娘的安慰语与恶魔娘的骂人话不能混在一起
      const overlap = dialect.soft.filter((line) => dialect.sharp.includes(line));
      expect(overlap).toHaveLength(0);
      [...dialect.soft, ...dialect.sharp].forEach((line) => {
        expect(line.trim().length).toBeGreaterThan(4);
      });
    });
  });

  it('天使娘是安慰人的话，恶魔娘是骂人的话，且川渝骂人话至少 300 条不重复', () => {
    const comfortPattern = /慢慢|歇|陪|别|莫|甭|嫑|勿|唔使|唔好|抱|缓|值得|站你|站您|站额|你这边|您这边|有我在|有事|听我|听额|听您|听侬|听俺|锡住|喝口|饮杯|热茶|热汤|顺顺气|定下神|定定神|倒倒|倒一倒|摆出来|讲出来|念叨|熬过去|够好|做得好|做得|得叻|巴适|雄起|扛|撑|我哋|唔开心|不痛快|委屈|憋屈|心里|抖下|靠到|莫硬撑|出嚟|乜都|好好|稳住|没得问题/;
    const scoldPattern = /瓜娃子|宝器|开腔|丢人|消停|害臊|损色|拉倒|收声|熄火|瞎胡闹|长点心|耍嘴皮子|瞎掰|瓣蒜|白话|打住|胡然|胡咧咧|戆度|捣浆糊|拎不清|献世|发噏风|扮晒嘢|搓把子|丢人现眼|歇菜|逗闷子|咋咋呼呼|看扁|大尾巴狼|幺蛾子|忽悠|吹上天|冒皮皮|假打|灯晃|小算盘|离谱|装/;
    DIALECTS.forEach((dialect) => {
      const comfortLines = getDialectLines(dialect.id, 'angel');
      const scoldLines = getDialectLines(dialect.id, 'demon');
      expect(comfortLines).toEqual(dialect.soft);
      expect(scoldLines).toEqual(dialect.sharp);
      expect(comfortLines.every((line) => comfortPattern.test(line))).toBe(true);
      expect(scoldLines.some((line) => scoldPattern.test(line))).toBe(true);
    });

    // 川渝话（四川话 + 重庆话）的恶魔娘骂人话：每种 300 条，合起来 600 条全部不重复
    const sichuanScold = getDialectLines('sichuan', 'demon');
    const chongqingScold = getDialectLines('chongqing', 'demon');
    expect(sichuanScold).toHaveLength(300);
    expect(chongqingScold).toHaveLength(300);
    const cyScold = [...sichuanScold, ...chongqingScold];
    expect(cyScold.length).toBeGreaterThanOrEqual(300);
    expect(new Set(cyScold).size).toBe(cyScold.length);
  });

  it('按角色取句子，未知方言回退到默认方言', () => {
    expect(getDialect('missing').id).toBe(DEFAULT_DIALECT_ID);
    expect(getDialect('guangdong').name).toBe('广东话');
    expect(getDialect('chongqing').name).toBe('重庆话');
    expect(getDialectLines('sichuan', 'angel')).toEqual(getDialect('sichuan').soft);
    expect(getDialectLines('sichuan', 'demon')).toEqual(getDialect('sichuan').sharp);
    expect(getDialectLines('missing', 'demon')).toEqual(DIALECTS[0].sharp);
    expect(getDialectLines('sichuan')).toEqual(getDialect('sichuan').soft);
  });

  it('pickDialectLine 不会连续给出同一句，并能处理非法参数', () => {
    const previous = getDialect('dongbei').sharp[0];
    for (let i = 0; i < 30; i += 1) {
      const line = pickDialectLine({ dialectId: 'dongbei', target: 'demon', previous });
      expect(getDialect('dongbei').sharp).toContain(line);
      expect(line).not.toBe(previous);
    }
    const fallback = pickDialectLine({ dialectId: 'missing', target: 'angel' });
    expect(getDialect('sichuan').soft).toContain(fallback);
    expect(getDialect('sichuan').soft).toContain(pickDialectLine());
  });
});

describe('ZWL：音乐播放器工具', () => {
  it('按歌名与曲风把音乐分为古风 / 可爱 / 潮流 / 流行', () => {
    expect(classifyMusic('青花瓷').id).toBe('guofeng');
    expect(classifyMusic('小星星').id).toBe('cute');
    expect(classifyMusic('双截棍').id).toBe('cool');
    expect(classifyMusic('随便一首歌').id).toBe('pop');
    expect(classifyMusic('Song', 'Hip-Hop/Rap').id).toBe('cool');
    expect(classifyMusic("Song", "Children's Music").id).toBe('cute');
    expect(classifyMusic('Song', 'Classical').id).toBe('guofeng');
    expect(Object.keys(MUSIC_GENRES).sort()).toEqual(['cool', 'cute', 'guofeng', 'pop']);
    expect(getGenre('missing').id).toBe('pop');
    expect(getGenre('guofeng').label).toBe('古风');
  });

  it('默认播放列表 6 首、快捷搜索 5 个，字段与曲风合法', () => {
    expect(PLAYER_TRACKS).toHaveLength(6);
    expect(new Set(PLAYER_TRACKS.map((item) => item.id)).size).toBe(PLAYER_TRACKS.length);
    PLAYER_TRACKS.forEach((track) => {
      expect(track.title).toBeTruthy();
      expect(track.artist).toBeTruthy();
      expect(track.query).toContain(track.title);
      expect(MUSIC_GENRES[track.genreId]).toBeTruthy();
    });
    expect(QUICK_SEARCHES).toHaveLength(5);
    expect(QUICK_SEARCHES).toContain('二次元');
    expect(QUICK_SEARCHES).toContain('甜歌');
  });

  it('格式化播放时间，异常输入回退 0:00', () => {
    expect(formatMusicTime(0)).toBe('0:00');
    expect(formatMusicTime(-3)).toBe('0:00');
    expect(formatMusicTime(NaN)).toBe('0:00');
    expect(formatMusicTime('abc')).toBe('0:00');
    expect(formatMusicTime(5)).toBe('0:05');
    expect(formatMusicTime(65.9)).toBe('1:05');
    expect(formatMusicTime(3599)).toBe('59:59');
  });

  it('根据歌名、歌手与专辑推导音乐标签，未知歌曲回退为流行', () => {
    expect(deriveMusicTags('青花瓷')).toContain('guofeng');
    expect(deriveMusicTags({ title: '小星星', artist: '儿歌' })).toContain('cute');
    expect(deriveMusicTags({ title: '有點甜', artist: '汪苏泷' })).toContain('sweet');
    expect(deriveMusicTags('随便一首歌')).toEqual(['pop']);
    expect(deriveMusicTags({ title: '可愛くてごめん', artist: 'HoneyWorks' })).toEqual(
      expect.arrayContaining(['japanese', 'cute']),
    );
    expect(getMusicTag('guofeng').label).toBe('古风');
    expect(getMusicTag('missing')).toBeNull();
    expect(Object.keys(MUSIC_TAGS).length).toBeGreaterThanOrEqual(10);
  });

  it('normalizeYaohudTrack 清洗接口歌曲并拼接 https 封面', () => {
    const track = normalizeYaohudTrack(
      {
        n: 3,
        name: '青花瓷',
        singer: '周杰伦',
        album: '我很忙',
        image: 'http://imge.kugou.com/a.jpg',
      },
      'kg',
      '周杰伦',
    );
    expect(track).toMatchObject({
      id: 'kg:青花瓷|周杰伦',
      source: 'kg',
      query: '周杰伦',
      index: 3,
      title: '青花瓷',
      artist: '周杰伦',
      album: '我很忙',
      artwork: 'https://imge.kugou.com/a.jpg',
      genreId: 'guofeng',
    });
    expect(track.tags).toEqual(expect.arrayContaining(['guofeng']));
    expect(normalizeYaohudTrack({}, 'kg')).toBeNull();
    expect(normalizeYaohudTrack({ name: '晴天' }, 'tidal', '周杰伦')).toMatchObject({
      source: 'tidal',
      artist: '未知歌手',
    });
    const tidal = normalizeYaohudTrack(
      {
        n: 2,
        name: '热爱105°C的你',
        singer: '阿肆',
        image:
          'https://api.yaohud.cn/api/music/picture/img.php?t=tidal&id=8c435757-5c33-454a-97c9-3fdec40341d8',
      },
      'tidal',
      '热歌榜',
    );
    expect(tidal.artwork).toBe(
      'https://resources.tidal.com/images/8c435757/5c33/454a/97c9/3fdec40341d8/320x320.jpg',
    );
    expect(tidal.artworkAlt).toBe(
      'https://api.yaohud.cn/api/music/picture/img.php?t=tidal&id=8c435757-5c33-454a-97c9-3fdec40341d8',
    );
  });

  it('buildYaohudUrl / fetchMusicList 调用酷狗与 Tidal 搜索接口并带上密钥与 msg', async () => {
    const url = buildYaohudUrl('kg', { msg: '周杰伦', n: 2 });
    expect(url).toContain(YAOHUD_ENDPOINTS.kg);
    expect(url).toContain(`key=${YAOHUD_API_KEY}`);
    expect(url).toContain('msg=%E5%91%A8%E6%9D%B0%E4%BC%A6');
    expect(url).toContain('n=2');
    expect(() => buildYaohudUrl('missing', {})).toThrow('不支持的音乐来源');

    const originalFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (requestUrl) => {
      calls.push(String(requestUrl));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          msg: '请求成功',
          data: {
            songs: [
              {
                n: 1,
                name: '晴天',
                singer: '周杰伦',
                album: '叶惠美',
                image: 'http://imge.kugou.com/qingtian.jpg',
              },
              { n: 2, name: '稻香', singer: '周杰伦', album: '魔杰座' },
            ],
          },
        }),
      };
    };
    try {
      expect(await fetchMusicList('kg', '   ')).toEqual([]);
      expect(calls).toHaveLength(0);
      const results = await fetchMusicList('kg', '周杰伦');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toContain(YAOHUD_ENDPOINTS.kg);
      expect(calls[0]).toContain(`key=${YAOHUD_API_KEY}`);
      expect(calls[0]).toContain('msg=%E5%91%A8%E6%9D%B0%E4%BC%A6');
      expect(results).toHaveLength(2);
      expect(results[0]).toMatchObject({
        id: 'kg:晴天|周杰伦',
        source: 'kg',
        query: '周杰伦',
        index: 1,
        title: '晴天',
        artist: '周杰伦',
        artwork: 'https://imge.kugou.com/qingtian.jpg',
      });
      expect(results[0].tags).toContain('classic');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('音乐接口返回密钥错误或 HTTP 异常时抛出中文错误', async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () => ({
        ok: true,
        status: 200,
        json: async () => ({ code: 403, msg: '请求密钥KEY不正确！', data: null }),
      });
      await expect(fetchMusicList('tidal', '晴天')).rejects.toThrow('请求密钥KEY不正确');
      globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
      await expect(fetchMusicList('kg', '晴天')).rejects.toThrow('503');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('fetchHotChart 同时请求酷狗、Tidal 与网易云热歌榜并合并去重排名', async () => {
    const calls = [];
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      calls.push(url.toString());
      const msg = url.searchParams.get('msg');
      expect(msg).toBe(HOT_CHART_QUERY);
      if (url.pathname.endsWith('/wy')) {
        const n = Number(url.searchParams.get('n') || 1);
        const wySongs = [
          { name: '网易云热歌', songname: '云村歌手', album: '云村', picture: 'http://p1.music.126.net/wy.jpg' },
          { name: '晴天', songname: '周杰伦', album: '叶惠美' },
        ];
        return {
          ok: true,
          status: 200,
          json: async () => ({ code: 200, data: wySongs[n - 1] || wySongs[0] }),
        };
      }
      const songs = url.pathname.endsWith('/kg')
        ? [
            { n: 1, name: '偏爱', singer: '张芸京' },
            { n: 2, name: '晴天', singer: '周杰伦' },
          ]
        : [
            { n: 1, name: '热爱105°C的你', singer: '阿肆' },
            { n: 2, name: '晴天', singer: '周杰伦' },
            { n: 3, name: '四季予你', singer: '程響' },
          ];
      return { ok: true, status: 200, json: async () => ({ code: 200, data: { songs } }) };
    };
    const result = await fetchHotChart({ fetchImpl });
    expect(calls.some((item) => item.includes(YAOHUD_ENDPOINTS.kg))).toBe(true);
    expect(calls.some((item) => item.includes(YAOHUD_ENDPOINTS.tidal))).toBe(true);
    expect(calls.some((item) => item.includes(YAOHUD_ENDPOINTS.wy))).toBe(true);
    expect(result.sources).toEqual({ kg: true, tidal: true, wy: true });
    expect(result.tracks.map((track) => track.title)).toEqual([
      '偏爱',
      '热爱105°C的你',
      '网易云热歌',
      '晴天',
      '四季予你',
    ]);
    expect(result.tracks.map((track) => track.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(result.tracks[2].source).toBe('wy');
    expect(result.tracks[2].artwork).toBe('https://p1.music.126.net/wy.jpg');
  });

  it('fetchHotChart 支持按榜单分页拉取并在前 50 名截断', async () => {
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      const msg = url.searchParams.get('msg') || '';
      const source = url.pathname.endsWith('/kg')
        ? 'kg'
        : url.pathname.endsWith('/tidal')
          ? 'tidal'
          : 'wy';
      if (source === 'wy') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            code: 200,
            data: { name: `${msg}-网易云`, songname: '云村歌手', album: '' },
          }),
        };
      }
      const songs = Array.from({ length: 10 }, (_, index) => ({
        n: index + 1,
        name: `${msg}-${source}-${index + 1}`,
        singer: '测试歌手',
      }));
      return { ok: true, status: 200, json: async () => ({ code: 200, data: { songs } }) };
    };

    expect(TOP_CHART_LIMIT).toBe(50);
    expect(HOT_CHART_QUERIES[0]).toBe(HOT_CHART_QUERY);
    expect(HOT_CHART_PAGES.length).toBeGreaterThan(1);

    const all = await fetchHotChart({
      fetchImpl,
      queries: HOT_CHART_QUERIES,
      limit: TOP_CHART_LIMIT,
    });
    expect(all.tracks).toHaveLength(50);
    expect(all.tracks.map((track) => track.rank)).toEqual(
      Array.from({ length: 50 }, (_, index) => index + 1),
    );
    expect(all.sources).toEqual({ kg: true, tidal: true, wy: true });

    const first = await fetchHotChart({
      fetchImpl,
      queries: HOT_CHART_PAGES[0],
      limit: TOP_CHART_LIMIT,
    });
    expect(first.tracks.length).toBeGreaterThan(0);
    const second = await fetchHotChart({
      fetchImpl,
      queries: HOT_CHART_PAGES[1],
      includeWy: false,
      startRank: first.tracks.length + 1,
      exclude: new Set(first.tracks.map((track) => hotChartTrackKey(track))),
      limit: 50 - first.tracks.length,
    });
    expect(second.sources.wy).toBe(false);
    expect(second.tracks.length).toBeGreaterThan(0);
    expect(second.tracks[0].rank).toBe(first.tracks.length + 1);
    expect(
      second.tracks.some((track) =>
        first.tracks.some((item) => hotChartTrackKey(item) === hotChartTrackKey(track)),
      ),
    ).toBe(false);
  });

  it('每周音乐快照的热歌榜最多保留前 50 名', () => {
    const snapshot = normalizeMusicSnapshot({
      hotChart: Array.from({ length: 60 }, (_, index) => ({
        title: `榜单歌曲${index + 1}`,
        artist: '测试歌手',
        source: index % 2 ? 'tidal' : 'kg',
      })),
    });
    expect(snapshot.hotChart).toHaveLength(50);
    expect(snapshot.hotChart[49].rank).toBe(50);
    expect(snapshot.hotChart[49].title).toBe('榜单歌曲50');
  });

  it('网易云接口按 n 逐首搜索并在播放地址解析时优先使用 musicurl', async () => {
    const calls = [];
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      calls.push(url.toString());
      const n = Number(url.searchParams.get('n') || 1);
      const list = [
        { name: '晴天', songname: '周杰伦', album: '叶惠美', picture: 'http://p1.music.126.net/a.jpg' },
        { name: '晴天（温柔版）', songname: '小柔', album: '翻唱', picture: 'http://p1.music.126.net/b.jpg' },
      ];
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          data: { ...(list[n - 1] || list[0]), musicurl: 'https://music.163.com/song/media/outer/url?id=1.mp3' },
        }),
      };
    };
    const tracks = await fetchMusicList('wy', '晴天', { fetchImpl, limit: 2 });
    expect(tracks).toHaveLength(2);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toContain(YAOHUD_ENDPOINTS.wy);
    expect(calls[0]).toContain(`key=${YAOHUD_API_KEY}`);
    expect(calls[0]).toContain('n=1');
    expect(tracks[0]).toMatchObject({
      id: 'wy:晴天|周杰伦',
      source: 'wy',
      query: '晴天',
      index: 1,
      title: '晴天',
      artist: '周杰伦',
      artwork: 'https://p1.music.126.net/a.jpg',
    });
    expect(tracks[1].index).toBe(2);

    const resolved = await resolveTrackPlayUrl(
      { source: 'wy', title: '晴天', artist: '周杰伦', query: '晴天', index: 1 },
      { fetchImpl },
    );
    expect(resolved).toMatchObject({
      source: 'wy',
      name: '晴天',
      artist: '周杰伦',
      url: 'https://music.163.com/song/media/outer/url?id=1.mp3',
    });
  });

  it('pickRecommendTagIds 根据近期歌曲标签频次与最近顺序选标签，换一批会轮换', () => {
    const history = [
      { id: 'one', tags: ['cute', 'sweet'] },
      { id: 'two', tags: ['cute', 'guofeng'] },
    ];
    expect(pickRecommendTagIds(history, 0, 2)).toEqual(['cute', 'sweet']);
    expect(pickRecommendTagIds(history, 1, 2)).toEqual(['sweet', 'guofeng']);
    expect(pickRecommendTagIds([], 0, 2)).toEqual(DEFAULT_RECOMMEND_TAGS.slice(0, 2));
  });

  it('fetchRecommendations 按标签搜索相似歌曲并排除已听歌曲', async () => {
    const calls = [];
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      calls.push(url.toString());
      const msg = url.searchParams.get('msg');
      const songs =
        msg === '可爱'
          ? [
              { n: 1, name: '甜心', singer: 'A' },
              { n: 2, name: '可爱', singer: '杨丞琳' },
            ]
          : [
              { n: 1, name: '有点甜', singer: '汪苏泷' },
              { n: 2, name: '甜心', singer: 'A' },
            ];
      return { ok: true, status: 200, json: async () => ({ code: 200, data: { songs } }) };
    };
    const history = [{ id: 'kg:甜心|a', title: '甜心', artist: 'A', tags: ['cute', 'sweet'] }];
    const result = await fetchRecommendations({ history, refresh: 0, options: { fetchImpl } });
    expect(result.tags).toEqual(['cute', 'sweet']);
    expect(result.basedOn).toBe('甜心');
    expect(calls).toHaveLength(2);
    expect(calls.some((item) => item.includes('msg=%E5%8F%AF%E7%88%B1'))).toBe(true);
    expect(calls.some((item) => item.includes('msg=%E7%94%9C%E6%AD%8C'))).toBe(true);
    expect(result.tracks.map((track) => track.title)).toEqual(['可爱', '有点甜']);
    expect(result.tracks.every((track) => track.id !== 'kg:甜心|a')).toBe(true);
    expect(result.tracks[0].reasonTag).toBe('cute');
    expect(result.tracks[1].reasonTag).toBe('sweet');
  });

  it('resolveTrackPlayUrl 读取详情播放链接，来源失败时搜索兜底并切换另一个接口', async () => {
    const detailCalls = [];
    const fetchImpl = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      detailCalls.push(url.toString());
      const msg = url.searchParams.get('msg');
      const n = url.searchParams.get('n');
      if (url.pathname.endsWith('/kg')) {
        if (msg === '周杰伦' && n === '1') {
          return {
            ok: true,
            status: 200,
            json: async () => ({ code: 200, data: { name: '七里香', play_url: 'https://wrong.test/x.mp3' } }),
          };
        }
        if (msg === '晴天 周杰伦' && !n) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              code: 200,
              data: {
                songs: [
                  { n: 1, name: '晴天', singer: '周杰伦' },
                  { n: 2, name: '晴天', singer: '周杰伦' },
                ],
              },
            }),
          };
        }
        if (msg === '晴天 周杰伦' && n === '1') {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              code: 200,
              data: { name: '晴天', play_url: 'http://audio.test/qingtian.mp3' },
            }),
          };
        }
      }
      throw new Error('not mocked');
    };
    const track = { source: 'kg', title: '晴天', artist: '周杰伦', query: '周杰伦', index: 1 };
    const resolved = await resolveTrackPlayUrl(track, { fetchImpl });
    expect(resolved).toMatchObject({
      source: 'kg',
      url: 'https://audio.test/qingtian.mp3',
      name: '晴天',
    });
    expect(detailCalls.some((item) => item.includes('msg=%E6%99%B4%E5%A4%A9'))).toBe(true);

    const tidalCalls = [];
    const tidalOnlyFetch = async (requestUrl) => {
      const url = new URL(String(requestUrl));
      tidalCalls.push(url.toString());
      if (!url.pathname.endsWith('/tidal')) throw new Error('酷狗不可用');
      const msg = url.searchParams.get('msg');
      const n = url.searchParams.get('n');
      if (n === '1') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            code: 200,
            data: { name: '稻香', url: 'https://tidal.test/daoxiang.mp3' },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          code: 200,
          data: { songs: msg === '热歌榜' ? [] : [{ n: 1, name: '稻香', singer: '周杰伦' }] },
        }),
      };
    };
    const fallback = await resolveTrackPlayUrl(
      { source: 'kg', title: '稻香', artist: '周杰伦', query: '周杰伦', index: 1 },
      { fetchImpl: tidalOnlyFetch },
    );
    expect(fallback).toMatchObject({ source: 'tidal', url: 'https://tidal.test/daoxiang.mp3' });
    expect(tidalCalls.some((item) => item.includes(YAOHUD_ENDPOINTS.tidal))).toBe(true);
  });

  it('mergeRecentlyPlayed 与 toggleFavoriteTrack 去重并保留最近顺序', () => {
    const a = { id: 'a', title: 'A' };
    const b = { id: 'b', title: 'B' };
    let history = mergeRecentlyPlayed([], a);
    history = mergeRecentlyPlayed(history, b);
    history = mergeRecentlyPlayed(history, a);
    expect(history.map((item) => item.id)).toEqual(['a', 'b']);

    let favorites = toggleFavoriteTrack([], a);
    expect(favorites.map((item) => item.id)).toEqual(['a']);
    favorites = toggleFavoriteTrack(favorites, b);
    expect(favorites.map((item) => item.id)).toEqual(['b', 'a']);
    favorites = toggleFavoriteTrack(favorites, a);
    expect(favorites.map((item) => item.id)).toEqual(['b']);
  });

  it('本地旋律播放器在无浏览器音频环境下安全返回 null', () => {
    expect(SYNTH_DURATION).toBeGreaterThanOrEqual(60);
    expect(createSynthPlayer('pop')).toBeNull();
  });

  it('每周音乐快照：清洗热歌榜与标签歌曲池，并从标签池挑选推荐', () => {
    expect(MUSIC_FEED_FILE).toContain('live-music/music.json');
    const snapshot = normalizeMusicSnapshot({
      updatedAt: '2026-12-29T00:00:00.000Z',
      hotChartSources: { kg: true, tidal: true },
      hotChart: [
        { id: 'kg:偏爱|陈奕迅', source: 'kg', query: '热歌榜', index: 1, title: '偏爱', artist: '陈奕迅', rank: 9 },
        { id: 'kg:偏爱|陈奕迅', source: 'kg', title: '偏爱', artist: '陈奕迅' },
        { title: '热爱105°C的你', artist: '阿肆', source: 'tidal', artwork: 'http://img.test/a.jpg' },
        { title: '网易云热歌', artist: '云村歌手', source: 'wy', artwork: 'http://img.test/wy.jpg' },
        { title: '' },
      ],
      tagPools: {
        anime: [
          { id: 'kg:二次元心动|星野', title: '二次元心动', artist: '星野', tags: ['anime'] },
          { id: 'kg:重复|重复', title: '重复', artist: '重复' },
          { id: 'kg:重复|重复', title: '重复', artist: '重复' },
        ],
        cute: [{ id: 'kg:可爱也没关系|甜心', title: '可爱也没关系', artist: '甜心', tags: ['cute', 'sweet'] }],
        unknownTag: [{ title: '未知标签', artist: '某人' }],
      },
    });
    expect(snapshot.hotChart.map((track) => track.title)).toEqual(['偏爱', '热爱105°C的你', '网易云热歌']);
    expect(snapshot.hotChart.map((track) => track.rank)).toEqual([1, 2, 3]);
    expect(snapshot.hotChart[1].artwork).toBe('https://img.test/a.jpg');
    expect(snapshot.hotChart[2].source).toBe('wy');
    expect(snapshot.hotChartSources).toEqual({ kg: true, tidal: true, wy: true });
    expect(Object.keys(snapshot.tagPools)).toEqual(['anime', 'cute']);
    expect(snapshot.tagPools.anime).toHaveLength(2);
    expect(snapshot.tagPools.anime[0].reasonTag).toBe('anime');

    const rec = pickSnapshotRecommendations(
      snapshot,
      [{ id: 'kg:听过|歌手', title: '听过', tags: ['cute'] }],
      0,
    );
    expect(rec.basedOn).toBe('听过');
    expect(rec.tags).toEqual(['cute', 'anime']);
    expect(rec.tracks.map((track) => track.title)).toEqual(['可爱也没关系', '二次元心动', '重复']);
    expect(rec.tracks[0].reasonTag).toBe('cute');

    expect(() => normalizeMusicSnapshot(null)).toThrow('格式不正确');
    expect(() => normalizeMusicSnapshot({ hotChart: [], tagPools: {} })).toThrow('为空');
  });

  it('loadMusicSnapshot 读取快照文件并拒绝异常返回', async () => {
    const calls = [];
    const fetchMock = async (url) => {
      calls.push(String(url));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          updatedAt: '2026-12-29T00:00:00.000Z',
          hotChart: [{ id: 'kg:晴天|周杰伦', source: 'kg', title: '晴天', artist: '周杰伦', rank: 1 }],
          tagPools: { anime: [{ id: 'kg:二次元|星', title: '二次元', artist: '星' }] },
        }),
      };
    };
    const snapshot = await loadMusicSnapshot({ fetchImpl: fetchMock });
    expect(calls[0]).toContain('live-music/music.json');
    expect(snapshot.hotChart[0].title).toBe('晴天');
    expect(snapshot.tagPools.anime[0].reasonTag).toBe('anime');

    await expect(
      loadMusicSnapshot({
        fetchImpl: async () => ({ ok: false, status: 404, json: async () => ({}) }),
        force: true,
      }),
    ).rejects.toThrow('HTTP 404');
  });
});

describe('ZWL：方言记录数据库', () => {
  beforeEach(async () => {
    await clearRecords();
  });

  it('数据库名、版本与表名固定，记录不再包含任何邮件字段', () => {
    expect(RECORD_DB_NAME).toBe('peachy-tv-db');
    expect(RECORD_DB_VERSION).toBe(2);
    expect(RECORD_STORE_NAME).toBe('records');

    const entry = buildRecordEntry({
      target: 'demon',
      content: ' 你弄啥嘞，搁这儿瞎胡闹哩 ',
      dialectId: 'henan',
      time: new Date('2026-12-28T08:00:00'),
    });
    expect(entry).toMatchObject({
      target: 'demon',
      role: '恶魔娘',
      style: '火力全开',
      dialectId: 'henan',
      dialect: '河南话',
      content: '你弄啥嘞，搁这儿瞎胡闹哩',
      words: 12,
    });
    expect(entry.id).toMatch(/^rec_/);
    expect(entry.createdAt).toBe(new Date('2026-12-28T08:00:00').toISOString());
    expect(entry.updatedAt).toBe(entry.createdAt);
    expect(entry.time).toBeTruthy();
    expect(entry).not.toHaveProperty('emailTo');
    expect(entry).not.toHaveProperty('emailStatus');
    expect(entry).not.toHaveProperty('channel');
    expect(entry).not.toHaveProperty('mood');

    const angel = buildRecordEntry({
      target: 'angel',
      content: '今天辛苦啦',
      dialectId: 'shanghai',
    });
    expect(angel).toMatchObject({
      role: '天使娘',
      style: '暖心安慰',
      dialectId: 'shanghai',
      dialect: '上海话',
    });

    expect(buildRecordEntry({ target: 'angel', content: '   ' })).toBeNull();
    expect(sanitizeRecordEntry(null)).toBeNull();
  });

  it('sanitizeRecordEntry 兜底未知角色与方言，并支持按方言名称识别', () => {
    const byUnknown = sanitizeRecordEntry({ content: 'x', target: 'unknown', dialectId: 'missing' });
    expect(byUnknown).toMatchObject({
      target: 'angel',
      role: '天使娘',
      style: '暖心安慰',
      dialectId: DEFAULT_DIALECT_ID,
    });
    const byName = sanitizeRecordEntry({ content: 'x', target: 'demon', dialect: '东北话' });
    expect(byName).toMatchObject({ dialectId: 'dongbei', dialect: '东北话' });
    const byId = sanitizeRecordEntry({ content: 'y', dialect: 'guangdong' });
    expect(byId).toMatchObject({ dialectId: 'guangdong', dialect: '广东话' });
    const empty = sanitizeRecordEntry({ content: 'a'.repeat(900) });
    expect(empty.content).toHaveLength(600);
    expect(empty.words).toBe(600);
  });

  it('支持新增、读取、更新与删除记录，并按时间倒序排列', async () => {
    const first = await saveRecord(
      buildRecordEntry({
        target: 'angel',
        content: '第一句方言吐槽',
        dialectId: 'sichuan',
        time: new Date('2026-12-27T08:00:00'),
      }),
    );
    const second = await saveRecord(
      buildRecordEntry({
        target: 'demon',
        content: '第二句方言开骂',
        dialectId: 'dongbei',
        time: new Date('2026-12-28T08:00:00'),
      }),
    );
    let rows = await listRecords();
    expect(rows).toHaveLength(2);
    expect(rows.map((item) => item.id)).toEqual([second.id, first.id]);

    const updated = await updateRecord(first.id, {
      content: '改过的方言吐槽',
      dialectId: 'guangdong',
    });
    expect(updated).toMatchObject({
      id: first.id,
      content: '改过的方言吐槽',
      dialectId: 'guangdong',
      dialect: '广东话',
    });
    expect(updated.words).toBe('改过的方言吐槽'.length);
    expect(await updateRecord('missing', { content: 'x' })).toBeNull();

    expect(await deleteRecord(second.id)).toBe(true);
    rows = await listRecords();
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(first.id);
    expect(await deleteRecord('missing')).toBe(false);

    await clearRecords();
    expect(await listRecords()).toEqual([]);
  });

  it('可把数据库记录导出为 JSON / 文本文件，文件名使用 zwl-dialect 前缀', async () => {
    const entry = await saveRecord(
      buildRecordEntry({
        target: 'demon',
        content: '你搞么子鬼咯，莫在这里搓把子',
        dialectId: 'hunan',
        time: new Date('2026-12-28T08:00:00'),
      }),
    );
    const records = await listRecords();
    const exported = JSON.parse(exportRecordsAsJson(records, new Date('2026-12-28T09:00:00')));
    expect(exported.app).toBe('ZWL · 方言记录');
    expect(exported.database).toBe(RECORD_DB_NAME);
    expect(exported.table).toBe(RECORD_STORE_NAME);
    expect(exported.total).toBe(1);
    expect(exported.exportedAt).toBe(new Date('2026-12-28T09:00:00').toISOString());
    expect(exported.records[0]).toMatchObject({
      id: entry.id,
      target: 'demon',
      role: '恶魔娘',
      style: '火力全开',
      dialectId: 'hunan',
      dialect: '湖南话',
      content: '你搞么子鬼咯，莫在这里搓把子',
    });
    expect(exported.records[0]).not.toHaveProperty('emailTo');

    const payload = buildRecordsExport(records);
    expect(payload.total).toBe(1);

    const text = exportRecordsAsText(records);
    expect(text).toContain('ZWL · 方言记录');
    expect(text).toContain('恶魔娘 · 火力全开 · 湖南话');
    expect(text).toContain('你搞么子鬼咯，莫在这里搓把子');
    expect(text).toContain(RECORD_DB_NAME);
    expect(exportRecordsAsText([])).toContain('还没有记录');

    expect(buildExportFilename(new Date('2026-12-28T09:05:00'))).toBe(
      'zwl-dialect-20261228-0905.json',
    );
    expect(buildExportFilename(new Date('2026-12-28T09:05:00'), 'txt')).toBe(
      'zwl-dialect-20261228-0905.txt',
    );
    expect(RECORD_FALLBACK_KEY).toBe('peachy.v1.records.db');
  });
});

describe('ZWL：方言朗读', () => {
  const withSpeechEnv = async (run) => {
    const previousWindow = globalThis.window;
    const previousUtterance = globalThis.SpeechSynthesisUtterance;
    const spoken = [];
    let cancelled = 0;
    let voices = [];
    globalThis.window = {
      speechSynthesis: {
        speak(utterance) {
          spoken.push(utterance);
        },
        cancel() {
          cancelled += 1;
        },
        getVoices() {
          return voices;
        },
      },
    };
    globalThis.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
        this.lang = '';
        this.voice = null;
        this.rate = 1;
        this.pitch = 1;
        this.volume = 1;
      }
    };
    try {
      await run({
        spoken,
        getCancelled: () => cancelled,
        setVoices: (next) => {
          voices = next;
        },
      });
    } finally {
      if (typeof previousWindow === 'undefined') delete globalThis.window;
      else globalThis.window = previousWindow;
      if (typeof previousUtterance === 'undefined') delete globalThis.SpeechSynthesisUtterance;
      else globalThis.SpeechSynthesisUtterance = previousUtterance;
    }
  };

  it('不支持语音合成时安全返回 false', () => {
    expect(isSpeechSupported()).toBe(false);
    expect(speakDialectText('你个瓜娃子')).toBe(false);
    expect(stopSpeaking()).toBe(false);
  });

  it('用中文语音朗读句子，优先匹配方言语言，并触发开始 / 结束回调', async () => {
    await withSpeechEnv(async ({ spoken, getCancelled, setVoices }) => {
      let started = 0;
      let ended = 0;
      setVoices([
        { name: 'English Voice', lang: 'en-US' },
        { name: 'Mandarin Voice', lang: 'zh-CN' },
        { name: 'Cantonese Voice', lang: 'zh-HK' },
      ]);
      expect(isSpeechSupported()).toBe(true);
      expect(speakDialectText('   ')).toBe(false);

      expect(
        speakDialectText('你个瓜娃子，脑壳里装的是豆花儿迈', {
          dialectId: 'sichuan',
          onStart: () => {
            started += 1;
          },
          onEnd: () => {
            ended += 1;
          },
        }),
      ).toBe(true);
      expect(spoken).toHaveLength(1);
      expect(spoken[0].text).toBe('你个瓜娃子，脑壳里装的是豆花儿迈');
      expect(spoken[0].lang).toBe('zh-CN');
      expect(spoken[0].voice.name).toBe('Mandarin Voice');
      expect(getCancelled()).toBe(1);
      spoken[0].onstart();
      expect(started).toBe(1);
      spoken[0].onend();
      expect(ended).toBe(1);

      expect(
        speakDialectText('成日喺度讲废话', {
          dialectId: 'guangdong',
          onEnd: () => {
            ended += 1;
          },
        }),
      ).toBe(true);
      expect(spoken[1].lang).toBe('zh-HK');
      expect(spoken[1].voice.name).toBe('Cantonese Voice');
      expect(getCancelled()).toBe(2);
      spoken[1].onerror();
      expect(ended).toBe(2);

      expect(stopSpeaking()).toBe(true);
      expect(getCancelled()).toBe(3);
    });
  });

  it('没有中文语音时仍可朗读并回退到默认语音', async () => {
    await withSpeechEnv(async ({ spoken, setVoices }) => {
      setVoices([{ name: 'English Voice', lang: 'en-US' }]);
      expect(speakDialectText('你个宝器', { dialectId: 'chongqing' })).toBe(true);
      expect(spoken[0].lang).toBe('zh-CN');
      expect(spoken[0].voice).toBeNull();
    });
  });
});
