// 记录页卡通形象使用的发型与服装素材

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

export const SPECIAL_OUTFITS = [
  { id: 'angelGown', name: '天使纱裙', desc: '温柔治愈的优雅', color: '#FFE1EE', tone: 'pink' },
  { id: 'demonGown', name: '恶魔小礼裙', desc: '火力全开的气场', color: '#6E5A9C', tone: 'purple' },
];

export const ALL_OUTFITS = [...OUTFITS, ...SPECIAL_OUTFITS];

export function getHair(id) {
  return HAIR_STYLES.find((item) => item.id === id) || HAIR_STYLES[0];
}

export function getOutfit(id) {
  return ALL_OUTFITS.find((item) => item.id === id) || OUTFITS[0];
}
