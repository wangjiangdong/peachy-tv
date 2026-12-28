export const PALETTES = [
  {
    id: 'peach',
    name: '樱粉雾蓝',
    hint: '默认 · 淡粉 × 淡蓝',
    primary: '#FF8FAE',
    secondary: '#7FB1FF',
  },
  {
    id: 'cream',
    name: '蜜桃奶油',
    hint: '温柔 · 奶杏 × 蜜桃',
    primary: '#FFA184',
    secondary: '#FFC27A',
  },
  {
    id: 'soda',
    name: '薄荷海盐',
    hint: '清爽 · 薄荷 × 海蓝',
    primary: '#67C9B7',
    secondary: '#7FB1FF',
  },
  {
    id: 'taro',
    name: '香芋晚霞',
    hint: '梦幻 · 香芋 × 樱粉',
    primary: '#B39AFF',
    secondary: '#FF9EC5',
  },
  {
    id: 'seasalt',
    name: '海盐苏打',
    hint: '安静 · 浅蓝 × 冰蓝',
    primary: '#74B3FF',
    secondary: '#A8D8FF',
  },
  {
    id: 'berry',
    name: '莓果奶昔',
    hint: '甜美 · 莓粉 × 鸢尾',
    primary: '#EF7AA4',
    secondary: '#998BFF',
  },
];

export const RADIUS_OPTIONS = [
  { id: 'round', label: '圆润', card: 28, poster: 24, button: 18 },
  { id: 'medium', label: '适中', card: 20, poster: 16, button: 14 },
  { id: 'crisp', label: '利落', card: 14, poster: 10, button: 10 },
];

export const PATTERN_OPTIONS = [
  { id: 'mist', label: '柔雾' },
  { id: 'plain', label: '纯色' },
  { id: 'dots', label: '点点' },
];

export const DEFAULT_SETTINGS = {
  mode: 'light',
  paletteId: 'peach',
  custom: { primary: '#FF8FAE', secondary: '#7FB1FF' },
  radius: 'round',
  pattern: 'mist',
  autoplay: true,
};

export const STORAGE_KEYS = {
  settings: 'peachy.v1.settings',
  favorites: 'peachy.v1.favorites',
  progress: 'peachy.v1.progress',
  sources: 'peachy.v1.sources',
  game: 'peachy.v1.game',
  records: 'peachy.v1.records',
  mail: 'peachy.v1.mail',
};

function clamp01(n) {
  return Math.min(1, Math.max(0, n));
}

export function normalizeHex(hex, fallback = '#FF8FAE') {
  if (typeof hex !== 'string') return fallback;
  let value = hex.trim();
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    value = `#${value
      .slice(1)
      .split('')
      .map((c) => c + c)
      .join('')}`;
  }
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}

export function hexToRgb(hex) {
  const value = normalizeHex(hex);
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}

export function mix(hexA, hexB, amountB = 0.5) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = clamp01(amountB);
  const toHex = (n) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(a.r + (b.r - a.r) * t)}${toHex(a.g + (b.g - a.g) * t)}${toHex(
    a.b + (b.b - a.b) * t,
  )}`.toUpperCase();
}

export function alpha(hex, opacity) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp01(opacity)})`;
}

function channelLuminance(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
  );
}

export function contrastRatio(hexA, hexB) {
  const la = luminance(hexA);
  const lb = luminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function bestOn(hex) {
  const darkInk = '#2A1A31';
  const lightInk = '#FFFFFF';
  return contrastRatio(hex, darkInk) >= contrastRatio(hex, lightInk) ? darkInk : lightInk;
}

export function sanitizeSettings(raw) {
  const incoming = raw && typeof raw === 'object' ? raw : {};
  const presetIds = PALETTES.map((p) => p.id);
  const paletteId =
    incoming.paletteId === 'custom' || presetIds.includes(incoming.paletteId)
      ? incoming.paletteId
      : DEFAULT_SETTINGS.paletteId;
  const custom = {
    primary: normalizeHex(incoming.custom?.primary, DEFAULT_SETTINGS.custom.primary),
    secondary: normalizeHex(incoming.custom?.secondary, DEFAULT_SETTINGS.custom.secondary),
  };
  return {
    mode: incoming.mode === 'dark' ? 'dark' : 'light',
    paletteId,
    custom,
    radius: RADIUS_OPTIONS.some((r) => r.id === incoming.radius)
      ? incoming.radius
      : DEFAULT_SETTINGS.radius,
    pattern: PATTERN_OPTIONS.some((p) => p.id === incoming.pattern)
      ? incoming.pattern
      : DEFAULT_SETTINGS.pattern,
    autoplay: incoming.autoplay !== false,
  };
}

export function resolvePalette(settings) {
  if (settings.paletteId === 'custom') {
    return {
      id: 'custom',
      name: '自定义',
      primary: normalizeHex(settings.custom.primary, DEFAULT_SETTINGS.custom.primary),
      secondary: normalizeHex(settings.custom.secondary, DEFAULT_SETTINGS.custom.secondary),
    };
  }
  return PALETTES.find((p) => p.id === settings.paletteId) ?? PALETTES[0];
}

/**
 * 将用户设置转换为 CSS 变量。默认浅色主题保持低饱和的淡粉与淡蓝。
 */
export function buildTheme(settingsInput) {
  const settings = sanitizeSettings(settingsInput);
  const palette = resolvePalette(settings);
  const radius = RADIUS_OPTIONS.find((r) => r.id === settings.radius) ?? RADIUS_OPTIONS[0];
  const isDark = settings.mode === 'dark';

  const basePrimary = palette.primary;
  const baseSecondary = palette.secondary;

  let primary;
  let secondary;
  let bg;
  let bg2;
  let surface;
  let surface2;
  let ink;
  let inkSoft;
  let muted;
  let line;
  let primarySoft;
  let secondarySoft;
  let primaryTint;
  let secondaryTint;
  let primaryInk;
  let secondaryInk;
  let navBg;
  let glass;
  let shadow;
  let shadowSoft;
  let dot;

  if (!isDark) {
    primary = basePrimary;
    secondary = baseSecondary;
    bg = mix(mix('#FFFCFA', baseSecondary, 0.035), basePrimary, 0.03);
    bg2 = mix('#FBF9FF', baseSecondary, 0.07);
    surface = '#FFFFFF';
    surface2 = mix('#FFFFFF', baseSecondary, 0.055);
    ink = '#332B3C';
    inkSoft = '#5F556A';
    muted = '#74677F';
    line = 'rgba(58, 40, 72, 0.085)';
    primarySoft = mix('#FFFFFF', basePrimary, 0.24);
    secondarySoft = mix('#FFFFFF', baseSecondary, 0.24);
    primaryTint = mix('#FFFFFF', basePrimary, 0.1);
    secondaryTint = mix('#FFFFFF', baseSecondary, 0.1);
    primaryInk = mix(basePrimary, '#2A1830', 0.58);
    secondaryInk = mix(baseSecondary, '#18233F', 0.58);
    navBg = alpha('#FFFFFF', 0.84);
    glass = alpha('#FFFFFF', 0.62);
    shadow = `0 16px 38px ${alpha(basePrimary, 0.16)}, 0 4px 12px rgba(60, 40, 80, 0.05)`;
    shadowSoft = `0 8px 22px ${alpha(baseSecondary, 0.13)}`;
    dot = alpha(basePrimary, 0.14);
  } else {
    primary = mix(basePrimary, '#FFFFFF', 0.16);
    secondary = mix(baseSecondary, '#FFFFFF', 0.16);
    bg = mix(mix('#121019', baseSecondary, 0.07), basePrimary, 0.04);
    bg2 = mix('#15121E', baseSecondary, 0.08);
    surface = mix('#1D1827', basePrimary, 0.035);
    surface2 = mix('#272032', baseSecondary, 0.08);
    ink = '#F8F2F7';
    inkSoft = '#D6CDDF';
    muted = '#A79CB4';
    line = 'rgba(255, 255, 255, 0.09)';
    primarySoft = mix(surface, basePrimary, 0.3);
    secondarySoft = mix(surface, baseSecondary, 0.3);
    primaryTint = mix(bg, basePrimary, 0.13);
    secondaryTint = mix(bg, baseSecondary, 0.13);
    primaryInk = mix(basePrimary, '#FFFFFF', 0.62);
    secondaryInk = mix(baseSecondary, '#FFFFFF', 0.62);
    navBg = alpha(surface, 0.86);
    glass = alpha(surface, 0.62);
    shadow = '0 18px 42px rgba(0, 0, 0, 0.38), 0 4px 12px rgba(0, 0, 0, 0.2)';
    shadowSoft = '0 10px 26px rgba(0, 0, 0, 0.26)';
    dot = alpha(primary, 0.16);
  }

  const accentMid = mix(primary, secondary, 0.5);
  const onAccent = bestOn(accentMid);

  const style = {
    '--bg': bg,
    '--bg-2': bg2,
    '--surface': surface,
    '--surface-2': surface2,
    '--ink': ink,
    '--ink-soft': inkSoft,
    '--muted': muted,
    '--line': line,
    '--primary': primary,
    '--secondary': secondary,
    '--primary-soft': primarySoft,
    '--secondary-soft': secondarySoft,
    '--primary-tint': primaryTint,
    '--secondary-tint': secondaryTint,
    '--primary-ink': primaryInk,
    '--secondary-ink': secondaryInk,
    '--on-accent': onAccent,
    '--accent-gradient': `linear-gradient(120deg, ${primary} 0%, ${secondary} 100%)`,
    '--accent-gradient-soft': `linear-gradient(120deg, ${primarySoft} 0%, ${secondarySoft} 100%)`,
    '--nav-bg': navBg,
    '--glass': glass,
    '--glass-strong': isDark ? alpha(surface, 0.95) : alpha('#FFFFFF', 0.975),
    '--shadow': shadow,
    '--shadow-soft': shadowSoft,
    '--dot': dot,
    '--r-card': `${radius.card}px`,
    '--r-poster': `${radius.poster}px`,
    '--r-btn': `${radius.button}px`,
    '--r-sheet': `${radius.card + 6}px`,
    colorScheme: isDark ? 'dark' : 'light',
  };

  return {
    style,
    paletteName: palette.name,
    metaColor: bg,
  };
}
