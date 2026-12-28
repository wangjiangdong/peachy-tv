import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  PALETTES,
  buildTheme,
  contrastRatio,
  luminance,
  mix,
  normalizeHex,
  resolvePalette,
  sanitizeSettings,
} from '../src/lib/theme';

describe('主题系统', () => {
  it('默认主题采用淡粉 #FF8FAE 与淡蓝 #7FB1FF，并采用圆润圆角', () => {
    const { style } = buildTheme(DEFAULT_SETTINGS);
    expect(style['--primary']).toBe('#FF8FAE');
    expect(style['--secondary']).toBe('#7FB1FF');
    expect(style['--r-card']).toBe('28px');
    expect(style.colorScheme).toBe('light');
    expect(luminance(style['--bg'])).toBeGreaterThan(0.85);
  });

  it('所有预设配色在浅色与夜览模式下的正文、按钮与辅助文字都保持足够对比度', () => {
    for (const mode of ['light', 'dark']) {
      for (const palette of PALETTES) {
        const { style } = buildTheme({ ...DEFAULT_SETTINGS, mode, paletteId: palette.id });
        const accentMid = mix(style['--primary'], style['--secondary'], 0.5);
        const label = `${mode}/${palette.id}`;
        expect(contrastRatio(style['--ink'], style['--bg']), `${label} 正文`).toBeGreaterThanOrEqual(7);
        expect(contrastRatio(style['--ink-soft'], style['--bg']), `${label} 次级正文`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(style['--muted'], style['--primary-tint']), `${label} 弱化文字`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(style['--on-accent'], accentMid), `${label} 渐变按钮`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(style['--primary-ink'], style['--primary-soft']), `${label} 主色标签`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(style['--secondary-ink'], style['--secondary-soft']), `${label} 辅色标签`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(style['--ink'], style['--primary-soft']), `${label} 选中态`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('夜览模式使用深色背景与浅色文字', () => {
    const { style, metaColor } = buildTheme({ ...DEFAULT_SETTINGS, mode: 'dark' });
    expect(style.colorScheme).toBe('dark');
    expect(luminance(style['--bg'])).toBeLessThan(0.06);
    expect(luminance(style['--ink'])).toBeGreaterThan(0.8);
    expect(metaColor).toBe(style['--bg']);
  });

  it('支持自定义主色与辅色，并同步切换圆角与背景样式', () => {
    const settings = sanitizeSettings({
      ...DEFAULT_SETTINGS,
      paletteId: 'custom',
      custom: { primary: '#ff7a59', secondary: '#4f8cff' },
      radius: 'crisp',
      pattern: 'dots',
    });
    const { style, paletteName } = buildTheme(settings);
    expect(paletteName).toBe('自定义');
    expect(style['--primary']).toBe('#FF7A59');
    expect(style['--secondary']).toBe('#4F8CFF');
    expect(style['--r-card']).toBe('14px');
    expect(style['--r-poster']).toBe('10px');
    expect(resolvePalette(settings).id).toBe('custom');
  });

  it('非法设置会回退到安全的默认值', () => {
    const safe = sanitizeSettings({
      mode: 'neon',
      paletteId: 'unknown',
      custom: { primary: 'not-a-color', secondary: '###' },
      radius: 'huge',
      pattern: 'noise',
      autoplay: 'yes',
    });
    expect(safe).toEqual(DEFAULT_SETTINGS);
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex('oops', '#123456')).toBe('#123456');
  });
});
