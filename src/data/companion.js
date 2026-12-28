// 桃气小伴：卡通形象的可换装部件、环境与默认设置

export const HAIR_STYLES = [
  { id: 'twintails', name: '粉樱双马尾', desc: '甜美元气', color: '#FF9EBB', shade: '#F17FA5', ribbon: '#8FC7FF' },
  { id: 'long', name: '星空长直发', desc: '温柔文静', color: '#7A78D4', shade: '#5F5DB8', ribbon: '#FFD3E4' },
  { id: 'short', name: '薄荷短发', desc: '清爽利落', color: '#93E2CF', shade: '#6FCBB6', ribbon: '#FFB7CE' },
  { id: 'bun', name: '蜜桃丸子头', desc: '俏皮可爱', color: '#FFB48A', shade: '#F49768', ribbon: '#FF8FAE' },
  { id: 'curly', name: '银月波浪卷', desc: '梦幻优雅', color: '#CBC7F6', shade: '#A9A4E6', ribbon: '#8FC7FF' },
  { id: 'bunny', name: '兔子双丸子', desc: '软萌兔系', color: '#C08A6A', shade: '#A06E52', ribbon: '#FFC4D8' },
  { id: 'bob', name: '呆毛短发', desc: '活泼机灵', color: '#F7D06E', shade: '#E3B84E', ribbon: '#FF8FAE' },
  { id: 'braid', name: '编发蝴蝶结', desc: '邻家少女', color: '#DBA580', shade: '#BE8662', ribbon: '#9CC7FF' },
];

export const OUTFITS = [
  { id: 'tshirt', name: '云朵 T 恤', desc: '清新日常装', color: '#FFB7CE', tone: 'pink' },
  { id: 'jk', name: '粉色 JK 制服', desc: '元气学院风', color: '#FF8FAE', tone: 'pink' },
  { id: 'lolita', name: '粉色洛丽塔', desc: '甜甜小公主', color: '#FFC0DA', tone: 'pink' },
  { id: 'cool', name: '酷潮流外套', desc: '街头酷盖风', color: '#3C3F63', tone: 'cool' },
  { id: 'hanfu', name: '淡青汉服', desc: '衣袂飘飘', color: '#9ADFD2', tone: 'cyan' },
  { id: 'qipao', name: '淡青旗袍', desc: '温婉东方韵', color: '#8FD8CB', tone: 'cyan' },
];

// 记录页专用服装，不在换装面板中展示
export const SPECIAL_OUTFITS = [
  { id: 'angelGown', name: '天使纱裙', desc: '好心情的守护', color: '#FFE1EE', tone: 'pink' },
  { id: 'demonGown', name: '恶魔小礼裙', desc: '坏心情的出口', color: '#6E5A9C', tone: 'purple' },
];

export const ALL_OUTFITS = [...OUTFITS, ...SPECIAL_OUTFITS];

export const SHOES = [
  { id: 'sneakers', name: '白色运动鞋', desc: '轻快百搭', color: '#FFFFFF' },
  { id: 'maryjane', name: '粉色小皮鞋', desc: '乖巧甜美', color: '#FF9EBB' },
  { id: 'boots', name: '酷黑马丁靴', desc: '酷感十足', color: '#3D3A4B' },
  { id: 'clogs', name: '古风木屐', desc: '古韵悠然', color: '#C99B73' },
  { id: 'crystal', name: '水晶鞋', desc: '闪亮梦幻', color: '#B9E4FF' },
  { id: 'bunny', name: '兔子拖鞋', desc: '软绵绵', color: '#FFE7F1' },
];

export const ENVIRONMENTS = [
  {
    id: 'sakura',
    name: '樱花庭院',
    desc: '粉色花瓣轻轻飘',
    reaction: { expression: 'happy', action: 'wave', line: '樱花雨落下来啦，好美呀～' },
  },
  {
    id: 'night',
    name: '星空夜晚',
    desc: '月亮和满天繁星',
    reaction: { expression: 'sleepy', action: 'wish', line: '今晚的星星好多呀，一起许个愿吧～' },
  },
  {
    id: 'bedroom',
    name: '温馨卧室',
    desc: '软绵绵的小窝',
    reaction: { expression: 'sleepy', action: 'tilt', line: '好想窝在软软的小床上呀～' },
  },
  {
    id: 'cloud',
    name: '云朵仙境',
    desc: '软乎乎的云朵',
    reaction: { expression: 'happy', action: 'float', line: '飘在云朵上啦，好轻呀～' },
  },
  {
    id: 'stage',
    name: '炫彩舞台',
    desc: '闪耀聚光灯',
    reaction: { expression: 'happy', action: 'dance', line: '灯光亮起，看我闪亮登场！' },
  },
  {
    id: 'beach',
    name: '海边日落',
    desc: '海浪与夕阳',
    reaction: { expression: 'happy', action: 'spin', line: '海风好舒服，一起看夕阳吧～' },
  },
  {
    id: 'snow',
    name: '雪夜童话',
    desc: '雪花轻轻飘落',
    reaction: { expression: 'happy', action: 'jump', line: '下雪啦！我们去堆雪人吧～' },
  },
];

// 点击或摸摸卡通形象时轮换的动作与台词
export const CLICK_REACTIONS = [
  { action: 'wave', expression: 'happy', line: '嗨嗨～你摸到我啦！' },
  { action: 'jump', expression: 'happy', line: '跳一跳，心情变好～' },
  { action: 'spin', expression: 'happy', line: '转圈圈给你看！' },
  { action: 'shy', expression: 'shy', line: '嘿嘿，有点害羞啦…' },
  { action: 'heart', expression: 'love', line: '接收到你的喜欢啦！' },
  { action: 'wink', expression: 'wink', line: '给你一个专属眨眼～' },
  { action: 'dance', expression: 'happy', line: '一起动起来吧！' },
  { action: 'tilt', expression: 'gentle', line: '歪头看你～' },
  { action: 'stomp', expression: 'angry', line: '哼，不许一直戳我啦！' },
  { action: 'sing', expression: 'happy', line: '啦啦啦～听我唱歌！' },
];

export const PERSISTENT_ACTIONS = new Set(['guofengDance', 'cuteDance', 'coolDance', 'dance', 'sing']);

export const DEFAULT_GAME_SETTINGS = {
  hair: 'twintails',
  outfit: 'tshirt',
  shoes: 'sneakers',
  environment: 'sakura',
  voiceId: 'sweet',
  autoListen: true,
};

function pickId(list, value, fallback) {
  return list.some((item) => item.id === value) ? value : fallback;
}

export function sanitizeGameSettings(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    hair: pickId(HAIR_STYLES, source.hair, DEFAULT_GAME_SETTINGS.hair),
    outfit: pickId(OUTFITS, source.outfit, DEFAULT_GAME_SETTINGS.outfit),
    shoes: pickId(SHOES, source.shoes, DEFAULT_GAME_SETTINGS.shoes),
    environment: pickId(ENVIRONMENTS, source.environment, DEFAULT_GAME_SETTINGS.environment),
    voiceId: typeof source.voiceId === 'string' && source.voiceId ? source.voiceId : DEFAULT_GAME_SETTINGS.voiceId,
    autoListen: source.autoListen !== false,
  };
}

export function getHair(id) {
  return HAIR_STYLES.find((item) => item.id === id) || HAIR_STYLES[0];
}

export function getOutfit(id) {
  return ALL_OUTFITS.find((item) => item.id === id) || OUTFITS[0];
}

export function getShoes(id) {
  return SHOES.find((item) => item.id === id) || SHOES[0];
}

export function getEnvironment(id) {
  return ENVIRONMENTS.find((item) => item.id === id) || ENVIRONMENTS[0];
}

export function nextInList(list, currentId) {
  const index = list.findIndex((item) => item.id === currentId);
  return list[(index + 1 + list.length) % list.length];
}
