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
  MUSIC_GENRES,
  PLAYER_TRACKS,
  QUICK_SEARCHES,
  SYNTH_DURATION,
  classifyMusic,
  createSynthPlayer,
  formatMusicTime,
  getGenre,
  searchMusicTracks,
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
    expect(QUICK_SEARCHES.length).toBeGreaterThanOrEqual(5);
    expect(QUICK_SEARCHES).toContain('青花瓷');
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

  it('searchMusicTracks 调用 iTunes 搜索并过滤无试听条目', async () => {
    const originalFetch = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          results: [
            {
              trackId: 101,
              trackName: '晴天',
              artistName: '周杰伦',
              previewUrl: 'https://audio.example/qingtian.m4a',
              artworkUrl100: 'https://img.example/100x100bb.jpg',
              primaryGenreName: 'Mandopop',
            },
            { trackId: 102, trackName: '没有试听', artistName: '某人', previewUrl: '' },
          ],
        }),
      };
    };
    try {
      expect(await searchMusicTracks('   ')).toEqual([]);
      expect(calls).toHaveLength(0);

      const results = await searchMusicTracks('晴天 周杰伦', 5);
      expect(calls).toHaveLength(1);
      expect(calls[0]).toContain('https://itunes.apple.com/search?term=');
      expect(calls[0]).toContain('media=music');
      expect(calls[0]).toContain('limit=5');
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        id: 'itunes-101',
        title: '晴天',
        artist: '周杰伦',
        previewUrl: 'https://audio.example/qingtian.m4a',
        artwork: 'https://img.example/300x300bb.jpg',
        genreName: 'Mandopop',
        genreId: 'pop',
        query: '晴天 周杰伦',
        source: 'itunes',
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('searchMusicTracks 在 HTTP 异常时抛错', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
    try {
      await expect(searchMusicTracks('晴天')).rejects.toThrow('503');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('本地旋律播放器在无浏览器音频环境下安全返回 null', () => {
    expect(SYNTH_DURATION).toBeGreaterThanOrEqual(60);
    expect(createSynthPlayer('pop')).toBeNull();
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
