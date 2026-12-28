import { describe, expect, it } from 'vitest';
import {
  CLICK_REACTIONS,
  ENVIRONMENTS,
  HAIR_STYLES,
  OUTFITS,
  SHOES,
  getEnvironment,
  getHair,
  getOutfit,
  getShoes,
  nextInList,
  sanitizeGameSettings,
} from '../src/data/companion';
import {
  EASTER_EGGS,
  EASTER_EGG_COUNT,
  findEasterEgg,
} from '../src/data/easterEggs';
import {
  MUSIC_GENRES,
  VOICE_TIMBRES,
  classifyMusic,
  getTimbre,
  pickSystemVoice,
} from '../src/lib/voice';
import {
  ACTIVATION_GUIDE,
  RECORD_EMAIL,
  RECORD_ENDPOINT,
  RECORD_TARGETS,
  WEB3FORMS_ENDPOINT,
  buildMailtoLink,
  buildRecordPayload,
  buildRecordText,
  buildWeb3FormsPayload,
  getRecordTarget,
  sendRecordEmail,
  sendViaWeb3Forms,
} from '../src/lib/records';

describe('桃气小伴：换装素材', () => {
  it('提供多种发型、服装、鞋子与环境，并支持点击互动', () => {
    expect(HAIR_STYLES.length).toBeGreaterThanOrEqual(6);
    expect(OUTFITS.length).toBeGreaterThanOrEqual(6);
    expect(SHOES.length).toBeGreaterThanOrEqual(6);
    expect(ENVIRONMENTS.length).toBeGreaterThanOrEqual(5);
    expect(CLICK_REACTIONS.length).toBeGreaterThanOrEqual(5);
    ENVIRONMENTS.forEach((env) => {
      expect(env.reaction.expression).toBeTruthy();
      expect(env.reaction.action).toBeTruthy();
      expect(env.reaction.line).toBeTruthy();
    });
  });

  it('sanitizeGameSettings 过滤非法值并保留合法设置', () => {
    expect(sanitizeGameSettings(null)).toMatchObject({
      hair: 'twintails',
      outfit: 'tshirt',
      shoes: 'sneakers',
      environment: 'sakura',
      autoListen: true,
    });
    const next = sanitizeGameSettings({
      hair: 'bun',
      outfit: 'not-exist',
      shoes: 'boots',
      environment: 'snow',
      voiceId: 'devil',
      autoListen: false,
    });
    expect(next).toEqual({
      hair: 'bun',
      outfit: 'tshirt',
      shoes: 'boots',
      environment: 'snow',
      voiceId: 'devil',
      autoListen: false,
    });
  });

  it('查询与轮换工具在非法 id 时安全兜底', () => {
    expect(getHair('missing').id).toBe(HAIR_STYLES[0].id);
    expect(getOutfit('missing').id).toBe(OUTFITS[0].id);
    expect(getOutfit('angelGown').id).toBe('angelGown');
    expect(getOutfit('demonGown').id).toBe('demonGown');
    expect(getShoes('missing').id).toBe(SHOES[0].id);
    expect(getEnvironment('missing').id).toBe(ENVIRONMENTS[0].id);
    expect(nextInList(HAIR_STYLES, HAIR_STYLES[HAIR_STYLES.length - 1].id).id).toBe(
      HAIR_STYLES[0].id,
    );
  });

  it('古风为淡青旗袍/汉服，可爱为粉色 JK/洛丽塔，潮流为酷外套', () => {
    const cyan = OUTFITS.filter((item) => item.tone === 'cyan').map((item) => item.id);
    expect(cyan).toEqual(expect.arrayContaining(['qipao', 'hanfu']));
    MUSIC_GENRES.guofeng.outfits.forEach((id) => expect(cyan).toContain(id));
    const pink = OUTFITS.filter((item) => item.tone === 'pink').map((item) => item.id);
    expect(pink).toEqual(expect.arrayContaining(['jk', 'lolita']));
    MUSIC_GENRES.cute.outfits.forEach((id) => expect(pink).toContain(id));
    expect(MUSIC_GENRES.cool.outfits).toContain('cool');
    expect(getOutfit('cool').tone).toBe('cool');
  });
});

describe('桃气小伴：50 个彩蛋', () => {
  it('共有 50 个彩蛋且编号唯一、字段完整', () => {
    expect(EASTER_EGGS).toHaveLength(50);
    expect(EASTER_EGG_COUNT).toBe(50);
    expect(new Set(EASTER_EGGS.map((egg) => egg.id)).size).toBe(50);
    EASTER_EGGS.forEach((egg, index) => {
      expect(egg.id).toBe(index + 1);
      expect(egg.category).toBeTruthy();
      expect(egg.title).toBeTruthy();
      expect(egg.triggers.length).toBeGreaterThan(0);
      expect(egg.reply).toBeTruthy();
      expect(egg.note).toBeTruthy();
      expect(egg.effect).toBeTypeOf('object');
    });
  });

  it('提到王姜东会说出「我爱你」并出现爱心', () => {
    const egg = findEasterEgg('王姜东');
    expect(egg?.id).toBe(1);
    expect(egg.reply).toBe('我爱你');
    expect(egg.effect.hearts).toBe(true);
    expect(egg.effect.expression).toBe('love');
    expect(findEasterEgg('今天看到王姜东了')?.id).toBe(1);
  });

  it('说播放音乐进入点歌模式，不直接播放', () => {
    const egg = findEasterEgg('播放音乐');
    expect(egg?.id).toBe(2);
    expect(egg.reply).toContain('想听什么歌');
    expect(egg.effect.requestMusic).toBe(true);
  });

  it('长触发词优先于短触发词，并支持大小写与标点', () => {
    expect(findEasterEgg('你好笨')?.id).toBe(14);
    expect(findEasterEgg('你好')?.id).toBe(4);
    expect(findEasterEgg('Hello！')?.id).toBe(4);
    expect(findEasterEgg('JK制服')?.id).toBe(35);
    expect(findEasterEgg('古风')?.id).toBe(31);
    expect(findEasterEgg('古风')?.effect.outfit).toBe('hanfu');
    expect(findEasterEgg('换装')?.id).toBe(26);
    expect(findEasterEgg('今天天气真不错')).toBeNull();
    expect(findEasterEgg('')).toBeNull();
  });
});

describe('桃气小伴：音色与音乐分类', () => {
  it('至少提供 10 种音色且 id 唯一', () => {
    expect(VOICE_TIMBRES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(VOICE_TIMBRES.map((item) => item.id)).size).toBe(VOICE_TIMBRES.length);
    expect(getTimbre('missing').id).toBe(VOICE_TIMBRES[0].id);
    expect(getTimbre('devil').name).toBeTruthy();
  });

  it('优先选择中文系统语音并按提示匹配音色', () => {
    const voices = [
      { name: 'English Voice', lang: 'en-US' },
      { name: 'Microsoft Xiaoxiao', lang: 'zh-CN' },
      { name: 'Microsoft Yunxi', lang: 'zh-CN' },
    ];
    expect(pickSystemVoice(getTimbre('boy'), voices)?.name).toContain('Yunxi');
    expect(pickSystemVoice(getTimbre('sweet'), voices)?.name).toContain('Xiaoxiao');
    expect(pickSystemVoice(getTimbre('sweet'), [])).toBeNull();
  });

  it('按歌名把音乐分为古风 / 可爱 / 潮流 / 流行', () => {
    expect(classifyMusic('青花瓷').id).toBe('guofeng');
    expect(classifyMusic('小星星').id).toBe('cute');
    expect(classifyMusic('双截棍').id).toBe('cool');
    expect(classifyMusic('随便一首歌').id).toBe('pop');
    expect(classifyMusic('Song', 'Hip-Hop/Rap').id).toBe('cool');
    expect(classifyMusic('Song', 'Children\'s Music').id).toBe('cute');
    expect(classifyMusic('Song', 'Classical').id).toBe('guofeng');
  });
});

describe('记录页：邮件发送', () => {
  it('记录会发送到 15736514172@163.com', () => {
    expect(RECORD_EMAIL).toBe('15736514172@163.com');
    expect(RECORD_ENDPOINT).toContain('15736514172@163.com');
    expect(RECORD_TARGETS.angel.name).toBe('天使娘');
    expect(RECORD_TARGETS.demon.name).toBe('恶魔娘');
    expect(getRecordTarget('missing').id).toBe('angel');
  });

  it('构造包含角色与内容的发送数据与 mailto 链接', () => {
    const payload = buildRecordPayload({
      target: 'demon',
      content: ' 今天有点不开心 ',
      time: new Date('2026-12-28T08:00:00'),
    });
    expect(payload.name).toContain('恶魔娘');
    expect(payload.role).toBe('恶魔娘');
    expect(payload.mood).toBe(RECORD_TARGETS.demon.mood);
    expect(payload.message).toBe('今天有点不开心');
    expect(payload._subject).toContain('恶魔娘');
    const mailto = buildMailtoLink({ target: 'angel', content: '开心' });
    expect(mailto.startsWith(`mailto:${RECORD_EMAIL}`)).toBe(true);
    expect(decodeURIComponent(mailto)).toContain('开心');
    const text = buildRecordText({ target: 'angel', content: '开心' });
    expect(text).toContain(RECORD_EMAIL);
    expect(text).toContain('开心');
  });

  it('构造 Web3Forms 提交数据', () => {
    const payload = buildWeb3FormsPayload({
      target: 'angel',
      content: ' 今天很开心 ',
      accessKey: ' key-123 ',
      time: new Date('2026-12-28T08:00:00'),
    });
    expect(payload.access_key).toBe('key-123');
    expect(payload.subject).toContain('天使娘');
    expect(payload.from_name).toContain('桃气 TV');
    expect(payload.name).toContain('天使娘');
    expect(payload.message).toBe('今天很开心');
    expect(payload.botcheck).toBe('');
  });

  it('空内容不发送', async () => {
    let called = false;
    const result = await sendRecordEmail({
      target: 'angel',
      content: '   ',
      fetchImpl: async () => {
        called = true;
        return { ok: true, json: async () => ({ success: 'true' }) };
      },
    });
    expect(result.ok).toBe(false);
    expect(called).toBe(false);
  });

  it('配置 Access Key 后优先走 Web3Forms 通道', async () => {
    const calls = [];
    const ok = await sendRecordEmail({
      target: 'angel',
      content: '今天很开心',
      accessKey: 'abcd-key',
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return { ok: true, status: 200, json: async () => ({ success: true, message: 'Email sent successfully!' }) };
      },
    });
    expect(ok.ok).toBe(true);
    expect(ok.channel).toBe('web3forms');
    expect(calls[0].url).toBe(WEB3FORMS_ENDPOINT);
    const body = JSON.parse(calls[0].init.body);
    expect(body.access_key).toBe('abcd-key');
    expect(body.name).toContain('天使娘');
    expect(body.message).toBe('今天很开心');

    const failed = await sendViaWeb3Forms({
      target: 'angel',
      content: '今天很开心',
      accessKey: 'bad-key',
      fetchImpl: async () => ({
        ok: false,
        status: 200,
        json: async () => ({ success: false, message: 'Invalid access key. Please check the access key.' }),
      }),
    });
    expect(failed.ok).toBe(false);
    expect(failed.error).toContain('Access Key');
  });

  it('默认 FormSubmit 通道：成功、需要激活与失败时的提示', async () => {
    const calls = [];
    const ok = await sendRecordEmail({
      target: 'angel',
      content: '今天很开心',
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return { ok: true, status: 200, json: async () => ({ success: 'true', message: 'ok' }) };
      },
    });
    expect(ok.ok).toBe(true);
    expect(ok.channel).toBe('formsubmit');
    expect(calls[0].url).toBe(RECORD_ENDPOINT);
    expect(calls[0].init.method).toBe('POST');
    const body = JSON.parse(calls[0].init.body);
    expect(body.name).toContain('天使娘');
    expect(body.message).toBe('今天很开心');

    const needActivation = await sendRecordEmail({
      target: 'demon',
      content: '有点生气',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          success: 'false',
          message: "This form needs Activation. We've sent you an email containing an 'Activate Form' link.",
        }),
      }),
    });
    expect(needActivation.ok).toBe(false);
    expect(needActivation.activationRequired).toBe(true);
    expect(needActivation.error).toBe(ACTIVATION_GUIDE);
    expect(needActivation.error).toContain('15736514172@163.com');

    const rejected = await sendRecordEmail({
      target: 'demon',
      content: '有点生气',
      fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({ message: '服务不可用' }) }),
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.error).toContain('服务不可用');

    const offline = await sendRecordEmail({
      target: 'demon',
      content: '有点生气',
      fetchImpl: async () => {
        throw new TypeError('Failed to fetch');
      },
    });
    expect(offline.ok).toBe(false);
    expect(offline.error).toContain('网络');

    const timeout = await sendRecordEmail({
      target: 'demon',
      content: '有点生气',
      fetchImpl: async () => {
        const error = new Error('timeout');
        error.name = 'TimeoutError';
        throw error;
      },
    });
    expect(timeout.ok).toBe(false);
    expect(timeout.error).toContain('超时');
  });
});
