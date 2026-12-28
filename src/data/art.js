import { hashString } from './catalog';

const SANS =
  "'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Helvetica Neue', sans-serif";
const SERIF = "Georgia, 'Times New Roman', 'Songti SC', serif";

const ART_PALETTES = [
  { bg: ['#FFE6EE', '#FFC3D6', '#FF9FBC'], ink: '#55243C', accent: '#FFFCEC', accent2: '#FF7FA5' },
  { bg: ['#E3F0FF', '#B7D4FF', '#8DB9F7'], ink: '#1D3459', accent: '#FFFDF7', accent2: '#5B93EA' },
  { bg: ['#EEE8FF', '#D0C2FF', '#AE9AF5'], ink: '#302555', accent: '#FFF6FB', accent2: '#8A73E8' },
  { bg: ['#E4F8F2', '#B8EADF', '#8AD8CA'], ink: '#164A46', accent: '#FFF9EC', accent2: '#4DBDAE' },
  { bg: ['#FFEDDD', '#FFD0B2', '#FFB08C'], ink: '#5A311F', accent: '#FFFCF5', accent2: '#FF8C63' },
  { bg: ['#FFF5D6', '#FFE5A3', '#FFD36E'], ink: '#56400F', accent: '#FFFDF5', accent2: '#F2B63A' },
  { bg: ['#E7ECFF', '#C4D0FF', '#9FB0F5'], ink: '#26305C', accent: '#FFF4F9', accent2: '#7389EA' },
  { bg: ['#FFE4EC', '#FFC6D8', '#BFD9FF'], ink: '#4B2C4E', accent: '#FFFFFF', accent2: '#FF8DAE' },
  { bg: ['#E9F1FF', '#D5E2FF', '#F3BFD8'], ink: '#382D61', accent: '#FFF9F3', accent2: '#7C97F0' },
  { bg: ['#F3E7FF', '#D7C8FF', '#F7BBD3'], ink: '#3D2A58', accent: '#FFF6EE', accent2: '#A184EC' },
  { bg: ['#2D294D', '#4B3E7D', '#7B5AA6'], ink: '#FFF5FA', accent: '#FFE3EC', accent2: '#FF9DBC' },
  { bg: ['#1D3557', '#34618F', '#6CA6D9'], ink: '#F4FAFF', accent: '#FFE7EF', accent2: '#9BD4FF' },
];

const MOTIFS = [
  'heart',
  'moon',
  'bloom',
  'wave',
  'city',
  'vinyl',
  'plane',
  'star',
  'frame',
  'mountain',
  'gate',
];

const REGION_MARKS = {
  kr: 'K-DRAMA',
  cn: 'C-DRAMA',
  jp: 'J-DRAMA',
  other: 'WORLD',
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sparkle(x, y, s, fill, opacity = 1) {
  return `<path d="M${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s}Z" fill="${fill}" opacity="${opacity}"/>`;
}

function cloud(x, y, scale, fill, opacity = 0.85) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}" opacity="${opacity}">
    <rect x="0" y="18" width="104" height="24" rx="12"/>
    <circle cx="28" cy="20" r="18"/>
    <circle cx="56" cy="11" r="25"/>
    <circle cx="84" cy="21" r="16"/>
  </g>`;
}

function flower(cx, cy, r, start, fill, center, opacity = 1) {
  let petals = '';
  for (let i = 0; i < 5; i += 1) {
    const angle = start + i * 72;
    petals += `<ellipse cx="${cx}" cy="${cy - r * 0.56}" rx="${(r * 0.35).toFixed(1)}" ry="${
      (r * 0.55).toFixed(1)
    }" transform="rotate(${angle} ${cx} ${cy})" fill="${fill}"/>`;
  }
  return `<g opacity="${opacity}">${petals}<circle cx="${cx}" cy="${cy}" r="${(
    r * 0.23
  ).toFixed(1)}" fill="${center}"/></g>`;
}

function dotGrid(p, opacity = 0.5) {
  return `<g fill="${p.ink}" opacity="${opacity}">
    <circle cx="44" cy="86" r="2.4"/><circle cx="60" cy="86" r="2.4"/><circle cx="76" cy="86" r="2.4"/>
    <circle cx="44" cy="102" r="2.4"/><circle cx="60" cy="102" r="2.4"/><circle cx="76" cy="102" r="2.4"/>
    <circle cx="44" cy="118" r="2.4"/><circle cx="60" cy="118" r="2.4"/><circle cx="76" cy="118" r="2.4"/>
  </g>`;
}

function renderMotif(motif, p) {
  switch (motif) {
    case 'heart':
      return `
        ${dotGrid(p, 0.3)}
        <circle cx="180" cy="172" r="128" fill="none" stroke="${p.accent2}" stroke-opacity=".4" stroke-width="1.6" stroke-dasharray="2 8" stroke-linecap="round"/>
        <path d="M180 312 C 96 248 52 184 80 124 C 104 70 166 72 180 128 C 194 72 256 70 280 124 C 308 184 264 248 180 312Z" fill="${p.accent2}" opacity=".92"/>
        <path d="M180 286 C 112 230 80 184 100 140 C 118 100 162 102 180 147 C 198 102 242 100 260 140 C 280 184 248 230 180 286Z" fill="${p.accent}" opacity=".72"/>
        <path d="M132 156 C 143 132 166 135 180 156" fill="none" stroke="${p.accent}" stroke-opacity=".95" stroke-width="6" stroke-linecap="round"/>
        ${sparkle(70, 96, 14, p.accent, 0.95)}
        ${sparkle(294, 92, 11, p.accent2, 0.9)}
        ${sparkle(302, 246, 17, p.accent, 0.95)}
        ${sparkle(62, 266, 10, p.accent2, 0.7)}
        ${sparkle(242, 60, 8, p.ink, 0.45)}
      `;
    case 'moon':
      return `
        <mask id="crescent" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="360">
          <rect width="360" height="360" fill="#ffffff"/>
          <circle cx="214" cy="150" r="78" fill="#000000"/>
        </mask>
        <circle cx="174" cy="172" r="116" fill="none" stroke="${p.accent2}" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 9"/>
        <circle cx="174" cy="172" r="94" fill="${p.accent}" mask="url(#crescent)"/>
        ${cloud(70, 238, 1.0, p.accent, 0.82)}
        ${cloud(212, 268, 0.78, p.accent2, 0.55)}
        ${cloud(36, 118, 0.58, p.accent, 0.45)}
        ${sparkle(268, 96, 14, p.accent, 0.95)}
        ${sparkle(300, 174, 8, p.accent2, 0.85)}
        ${sparkle(108, 86, 9, p.accent2, 0.8)}
        ${sparkle(84, 180, 6, p.ink, 0.4)}
      `;
    case 'bloom':
      return `
        <path d="M108 332 C 128 292 138 270 168 236" fill="none" stroke="${p.accent2}" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>
        <path d="M242 334 C 238 292 226 268 206 238" fill="none" stroke="${p.accent2}" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/>
        <path d="M268 332 C 270 300 276 282 286 262" fill="none" stroke="${p.accent}" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>
        ${flower(180, 168, 86, -90, p.accent, p.accent2, 0.96)}
        ${flower(88, 250, 44, -62, p.accent2, p.accent, 0.9)}
        ${flower(286, 244, 52, -110, p.accent, p.accent2, 0.92)}
        <ellipse cx="66" cy="136" rx="11" ry="17" transform="rotate(-34 66 136)" fill="${p.accent2}" opacity=".65"/>
        <ellipse cx="306" cy="146" rx="9" ry="14" transform="rotate(28 306 146)" fill="${p.accent}" opacity=".8"/>
        <ellipse cx="128" cy="92" rx="7" ry="11" transform="rotate(-14 128 92)" fill="${p.accent}" opacity=".7"/>
        ${sparkle(252, 92, 12, p.accent, 0.95)}
        ${sparkle(52, 200, 8, p.accent, 0.8)}
      `;
    case 'wave':
      return `
        <circle cx="252" cy="120" r="64" fill="${p.accent}" opacity=".92"/>
        <circle cx="252" cy="120" r="84" fill="none" stroke="${p.accent}" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="2 8"/>
        <path d="M80 104 q 11 -12 22 0 q 11 -12 22 0" fill="none" stroke="${p.ink}" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M126 82 q 8 -9 16 0 q 8 -9 16 0" fill="none" stroke="${p.ink}" stroke-opacity=".38" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M0 246 C 48 216 92 274 152 242 C 212 210 258 268 320 238 C 338 230 352 230 360 234 L360 360 L0 360 Z" fill="${p.accent2}" opacity=".55"/>
        <path d="M0 276 C 60 246 106 302 170 270 C 232 240 282 294 360 262 L360 360 L0 360 Z" fill="${p.accent}" opacity=".5"/>
        <path d="M0 306 C 66 282 126 326 192 300 C 258 274 302 316 360 298 L360 360 L0 360 Z" fill="${p.ink}" opacity=".22"/>
        <path d="M52 252 q 18 -16 36 0 M236 246 q 16 -14 32 0 M292 280 q 12 -10 24 0" fill="none" stroke="${p.accent}" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/>
        ${sparkle(100, 154, 10, p.accent, 0.9)}
        ${sparkle(78, 186, 5, p.accent2, 0.8)}
      `;
    case 'city': {
      const buildings = [
        [26, 232, 48, 120, p.accent, 0.92],
        [80, 260, 38, 92, p.accent2, 0.78],
        [124, 190, 58, 162, p.accent2, 0.9],
        [188, 238, 42, 114, p.accent, 0.72],
        [236, 174, 56, 178, p.accent, 0.94],
        [298, 252, 40, 100, p.accent2, 0.82],
      ];
      const windows = [
        [139, 206, 6, 8], [159, 206, 6, 8], [139, 226, 6, 8], [159, 226, 6, 8],
        [139, 246, 6, 8], [159, 246, 6, 8], [139, 266, 6, 8], [159, 266, 6, 8],
        [250, 192, 6, 8], [270, 192, 6, 8], [250, 212, 6, 8], [270, 212, 6, 8],
        [250, 232, 6, 8], [270, 232, 6, 8], [250, 252, 6, 8], [270, 252, 6, 8],
        [40, 250, 6, 8], [56, 250, 6, 8], [40, 272, 6, 8], [56, 272, 6, 8],
        [40, 294, 6, 8], [56, 294, 6, 8], [202, 256, 5, 7], [216, 256, 5, 7],
        [310, 270, 5, 7], [324, 270, 5, 7], [310, 290, 5, 7], [324, 290, 5, 7],
      ];
      return `
        <circle cx="254" cy="124" r="68" fill="${p.accent}" opacity=".9"/>
        <circle cx="254" cy="124" r="88" fill="none" stroke="${p.accent}" stroke-opacity=".32" stroke-width="1.4" stroke-dasharray="2 8"/>
        ${cloud(38, 104, 0.72, p.accent, 0.55)}
        ${buildings.map(([x, y, w, h, fill, op]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" opacity="${op}"/>`).join('')}
        ${windows.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${p.bg[0]}" opacity=".7"/>`).join('')}
        <path d="M264 174 L264 148 M254 156 L274 156" stroke="${p.accent}" stroke-opacity=".85" stroke-width="2.5" stroke-linecap="round"/>
        ${sparkle(96, 108, 12, p.accent, 0.95)}
        ${sparkle(324, 90, 8, p.accent2, 0.8)}
        ${sparkle(56, 158, 6, p.accent2, 0.6)}
      `;
    }
    case 'vinyl':
      return `
        <circle cx="176" cy="164" r="114" fill="#2A2034" opacity=".88"/>
        <circle cx="176" cy="164" r="98" fill="none" stroke="${p.accent}" stroke-opacity=".28" stroke-width="1.5"/>
        <circle cx="176" cy="164" r="82" fill="none" stroke="${p.accent}" stroke-opacity=".24" stroke-width="1.5"/>
        <circle cx="176" cy="164" r="66" fill="none" stroke="${p.accent2}" stroke-opacity=".45" stroke-width="2"/>
        <path d="M108 108 A 96 96 0 0 1 202 72" fill="none" stroke="${p.accent}" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>
        <circle cx="176" cy="164" r="42" fill="${p.accent2}"/>
        <circle cx="176" cy="164" r="30" fill="none" stroke="${p.accent}" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="2 5"/>
        <circle cx="176" cy="164" r="8" fill="${p.accent}"/>
        <path d="M292 66 L250 128" stroke="${p.ink}" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"/>
        <circle cx="292" cy="66" r="15" fill="${p.ink}" opacity=".82"/>
        <circle cx="250" cy="128" r="9" fill="${p.ink}" opacity=".75"/>
        <text x="42" y="116" font-family="${SANS}" font-size="34" font-weight="700" fill="${p.ink}" opacity=".72">♪</text>
        <text x="292" y="246" font-family="${SANS}" font-size="38" font-weight="700" fill="${p.accent2}" opacity=".95">♫</text>
        ${sparkle(312, 152, 11, p.accent, 0.95)}
        ${sparkle(58, 228, 10, p.accent, 0.9)}
        ${sparkle(304, 290, 7, p.ink, 0.4)}
      `;
    case 'plane':
      return `
        <circle cx="86" cy="106" r="52" fill="${p.accent}" opacity=".55"/>
        <circle cx="86" cy="106" r="68" fill="none" stroke="${p.accent2}" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="2 8"/>
        <path d="M46 272 C 96 164 166 292 232 186 C 270 126 302 108 322 90" fill="none" stroke="${p.ink}" stroke-opacity=".42" stroke-width="3" stroke-dasharray="1 12" stroke-linecap="round"/>
        ${cloud(58, 270, 1.05, p.accent, 0.9)}
        ${cloud(224, 286, 0.74, p.accent, 0.7)}
        ${cloud(250, 96, 0.56, p.accent2, 0.55)}
        <g transform="translate(282 116) rotate(-24)">
          <path d="M0 0 L78 26 L0 52 L18 26 Z" fill="${p.accent}" stroke="${p.ink}" stroke-opacity=".25" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M18 26 L78 26" stroke="${p.ink}" stroke-opacity=".35" stroke-width="1.6"/>
          <path d="M40 32 L48 44 L36 40" fill="none" stroke="${p.ink}" stroke-opacity=".3" stroke-width="1.5"/>
        </g>
        ${sparkle(140, 102, 13, p.accent2, 0.85)}
        ${sparkle(110, 142, 6, p.accent2, 0.65)}
        ${sparkle(190, 222, 10, p.accent, 0.85)}
      `;
    case 'star':
      return `
        <ellipse cx="180" cy="168" rx="152" ry="54" transform="rotate(-20 180 168)" fill="none" stroke="${p.accent2}" stroke-opacity=".45" stroke-width="1.6" stroke-dasharray="3 8"/>
        <ellipse cx="180" cy="168" rx="104" ry="118" transform="rotate(28 180 168)" fill="none" stroke="${p.accent}" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="2 9"/>
        <path d="M180 66 Q 186 162 282 168 Q 186 174 180 270 Q 174 174 78 168 Q 174 162 180 66 Z" fill="${p.accent}" opacity=".96"/>
        <path d="M180 112 Q 184 164 236 168 Q 184 172 180 224 Q 176 172 124 168 Q 176 164 180 112 Z" fill="${p.accent2}" opacity=".88"/>
        ${sparkle(284, 88, 30, p.accent2, 0.95)}
        ${sparkle(82, 244, 24, p.accent, 0.9)}
        ${sparkle(292, 244, 14, p.accent, 0.85)}
        ${sparkle(68, 96, 11, p.accent2, 0.8)}
        ${sparkle(240, 52, 8, p.ink, 0.45)}
        <circle cx="180" cy="168" r="4" fill="${p.accent}"/>
        <circle cx="246" cy="268" r="5" fill="${p.accent2}" opacity=".7"/>
        <circle cx="104" cy="72" r="4" fill="${p.accent}" opacity=".8"/>
      `;
    case 'frame':
      return `
        <g transform="rotate(-8 126 172)">
          <rect x="44" y="66" width="160" height="208" rx="10" fill="${p.accent}" opacity=".92"/>
          <rect x="58" y="82" width="132" height="140" rx="5" fill="${p.accent2}" opacity=".8"/>
          <circle cx="148" cy="118" r="22" fill="${p.accent}" opacity=".9"/>
          <path d="M58 190 C 86 160 108 206 136 178 C 158 156 174 180 190 168 L190 222 L58 222 Z" fill="${p.accent}" opacity=".55"/>
          <rect x="62" y="238" width="78" height="7" rx="3.5" fill="${p.ink}" opacity=".25"/>
          <rect x="62" y="252" width="48" height="6" rx="3" fill="${p.ink}" opacity=".15"/>
        </g>
        <g transform="rotate(7 244 196)">
          <rect x="148" y="94" width="164" height="212" rx="10" fill="${p.accent}" opacity=".96"/>
          <rect x="162" y="110" width="136" height="144" rx="5" fill="${p.ink}" opacity=".78"/>
          <path d="M230 232 C 202 212 186 194 196 176 C 204 160 224 162 230 180 C 236 162 256 160 264 176 C 274 194 258 212 230 232Z" fill="${p.accent2}"/>
          ${sparkle(286, 132, 10, p.accent, 0.9)}
          <rect x="168" y="266" width="86" height="7" rx="3.5" fill="${p.ink}" opacity=".25"/>
          <rect x="168" y="280" width="54" height="6" rx="3" fill="${p.ink}" opacity=".15"/>
        </g>
        <rect x="126" y="56" width="70" height="24" rx="4" transform="rotate(-8 161 68)" fill="${p.accent2}" opacity=".65"/>
        <rect x="228" y="82" width="64" height="22" rx="4" transform="rotate(7 260 93)" fill="${p.accent2}" opacity=".5"/>
        ${sparkle(320, 250, 12, p.accent, 0.9)}
        ${sparkle(36, 126, 8, p.accent2, 0.8)}
      `;
    case 'mountain':
      return `
        <circle cx="258" cy="112" r="54" fill="${p.accent}" opacity=".92"/>
        <circle cx="258" cy="112" r="72" fill="none" stroke="${p.accent}" stroke-opacity=".32" stroke-width="1.4" stroke-dasharray="2 8"/>
        <path d="M4 322 L122 142 L202 262 L252 190 L356 322 Z" fill="${p.accent2}" opacity=".58"/>
        <path d="M100 176 L122 142 L146 176 L130 168 L118 180 L110 168 Z" fill="${p.accent}" opacity=".9"/>
        <path d="M236 214 L252 190 L270 216 L256 208 L246 218 L242 208 Z" fill="${p.accent}" opacity=".85"/>
        <path d="M-20 342 L92 190 L184 288 L246 224 L380 342 Z" fill="${p.ink}" opacity=".78"/>
        <path d="M70 218 L92 190 L116 220 L100 212 L88 224 L80 214 Z" fill="${p.accent}" opacity=".85"/>
        <path d="M224 250 L246 224 L270 252 L252 244 L240 254 L234 244 Z" fill="${p.accent}" opacity=".8"/>
        <path d="M22 286 C 70 270 102 286 146 280 M228 292 C 266 280 296 292 334 282" fill="none" stroke="${p.accent}" stroke-opacity=".65" stroke-width="3.5" stroke-linecap="round"/>
        ${cloud(40, 100, 0.62, p.accent, 0.5)}
        ${sparkle(84, 92, 11, p.accent, 0.9)}
        ${sparkle(310, 168, 9, p.accent2, 0.85)}
        ${sparkle(194, 118, 6, p.accent, 0.75)}
      `;
    case 'gate':
    default:
      return `
        <circle cx="180" cy="158" r="98" fill="${p.accent}" opacity=".86"/>
        <circle cx="180" cy="158" r="118" fill="none" stroke="${p.accent}" stroke-opacity=".3" stroke-width="1.5" stroke-dasharray="3 8"/>
        ${cloud(42, 142, 0.72, p.accent, 0.62)}
        ${cloud(218, 90, 0.62, p.accent, 0.52)}
        <g opacity=".92">
          <path d="M94 164 Q 138 160 158 126 L 202 126 Q 222 160 266 164 Q 244 174 232 184 L 128 184 Q 116 174 94 164 Z" fill="${p.ink}"/>
          <path d="M152 126 Q 180 116 208 126 L 202 126 L 158 126 Z" fill="${p.ink}"/>
          <rect x="136" y="184" width="88" height="52" fill="${p.accent2}" opacity=".9"/>
          <rect x="148" y="190" width="8" height="40" fill="${p.accent}" opacity=".75"/>
          <rect x="176" y="190" width="8" height="40" fill="${p.accent}" opacity=".75"/>
          <rect x="204" y="190" width="8" height="40" fill="${p.accent}" opacity=".75"/>
          <path d="M72 246 Q 116 248 134 226 L 226 226 Q 244 248 288 246 Q 264 262 250 266 L 110 266 Q 96 262 72 246 Z" fill="${p.ink}"/>
          <rect x="124" y="266" width="112" height="64" fill="${p.accent2}" opacity=".86"/>
          <path d="M164 330 L164 306 Q 180 286 196 306 L196 330 Z" fill="${p.ink}" opacity=".82"/>
          <rect x="150" y="278" width="8" height="44" fill="${p.accent}" opacity=".7"/>
          <rect x="202" y="278" width="8" height="44" fill="${p.accent}" opacity=".7"/>
        </g>
        <path d="M62 330 L298 330" stroke="${p.ink}" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>
        ${flower(78, 100, 22, -90, p.accent2, p.accent, 0.95)}
        ${flower(112, 74, 15, -60, p.accent, p.accent2, 0.9)}
        ${sparkle(300, 128, 12, p.accent, 0.95)}
        ${sparkle(56, 198, 9, p.accent, 0.8)}
        ${sparkle(308, 186, 7, p.accent2, 0.8)}
      `;
  }
}

function resolveArt(show) {
  const seed = hashString(`${show?.id ?? ''}:${show?.title ?? ''}`);
  let paletteIndex;
  if (typeof show?.palette === 'number' && Number.isFinite(show.palette)) {
    paletteIndex = ((show.palette % ART_PALETTES.length) + ART_PALETTES.length) % ART_PALETTES.length;
  } else {
    paletteIndex = seed % ART_PALETTES.length;
  }
  const motif =
    show?.motif && MOTIFS.includes(show.motif) ? show.motif : MOTIFS[seed % MOTIFS.length];
  const mark = REGION_MARKS[show?.region] ?? 'PEACHY';
  return { palette: ART_PALETTES[paletteIndex], motif, mark, seed };
}

const TITLE_LINE_OVERRIDES = {
  普罗旺斯的慢时光: ['普罗旺斯的', '慢时光'],
};

function splitTitle(title) {
  const text = String(title || '未命名');
  const chars = Array.from(text);
  const override = TITLE_LINE_OVERRIDES[text];
  if (override) {
    return { lines: override, fontSize: 42, ys: [428, 480] };
  }
  // 7 个字以内尽量单行排布，避免把词语拆开；长标题再拆成两行
  if (chars.length <= 7) {
    const sizes = { 3: 62, 4: 58, 5: 54, 6: 46, 7: 40 };
    return {
      lines: [chars.join('')],
      fontSize: sizes[chars.length] || 40,
      ys: [466],
    };
  }
  const punctuation = '，。、！？：；,.;!?:';
  let cut = Math.ceil(chars.length / 2);
  if (punctuation.includes(chars[cut])) cut += 1;
  else if (punctuation.includes(chars[cut - 1]) && cut > 1) cut -= 1;
  cut = Math.min(chars.length - 1, Math.max(1, cut));
  return {
    lines: [chars.slice(0, cut).join(''), chars.slice(cut).join('')],
    fontSize: chars.length > 8 ? 38 : 42,
    ys: [428, 480],
  };
}

function buildPosterSvg(show) {
  const { palette: p, motif } = resolveArt(show);
  const info = splitTitle(show.title);
  const subtitle = String(show.subtitle || '').toUpperCase();
  const subSize = subtitle.length > 26 ? 8.6 : 9.8;
  const subSpacing = subtitle.length > 26 ? 1.6 : 2.4;
  const twoLines = info.lines.length > 1;
  const subY = twoLines ? 509 : 504;
  const metaY = 525;
  const metaText = `PEACHY ORIGINAL · ${show.year || new Date().getFullYear()} · 全${show.episodesCount || 1}集`;
  const ratingText = show.rating ? `★ ${Number(show.rating).toFixed(1)}` : 'NEW';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540" width="360" height="540">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg[0]}"/>
      <stop offset=".55" stop-color="${p.bg[1]}"/>
      <stop offset="1" stop-color="${p.bg[2]}"/>
    </linearGradient>
    <radialGradient id="glow" cx=".22" cy=".12" r=".85">
      <stop offset="0" stop-color="${p.accent}" stop-opacity=".62"/>
      <stop offset="1" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse">
      <circle cx="2.5" cy="2.5" r="1.15" fill="${p.ink}" opacity=".11"/>
    </pattern>
    <linearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${p.bg[0]}" stop-opacity="0"/>
      <stop offset=".45" stop-color="${p.bg[0]}" stop-opacity=".88"/>
      <stop offset="1" stop-color="${p.bg[0]}" stop-opacity=".98"/>
    </linearGradient>
  </defs>
  <rect width="360" height="540" fill="url(#bg)"/>
  <rect width="360" height="360" fill="url(#glow)"/>
  <rect width="360" height="370" fill="url(#dots)" opacity=".85"/>
  <g>${renderMotif(motif, p)}</g>
  <rect y="330" width="360" height="210" fill="url(#veil)"/>
  <rect x="13" y="13" width="334" height="514" rx="27" fill="none" stroke="${p.ink}" stroke-opacity=".1" stroke-width="1.2"/>
  ${info.lines
    .map(
      (line, index) =>
        `<text x="29" y="${info.ys[index]}" font-family="${SANS}" font-size="${info.fontSize}" font-weight="800" letter-spacing="1" fill="${p.ink}">${esc(line)}</text>`,
    )
    .join('\n  ')}
  <text x="31" y="${subY}" font-family="${SERIF}" font-style="italic" font-size="${subSize}" font-weight="700" letter-spacing="${subSpacing}" fill="${p.ink}" opacity=".7">${esc(subtitle)}</text>
  <text x="31" y="${metaY}" font-family="${SANS}" font-size="8.3" font-weight="650" letter-spacing=".65" fill="${p.ink}" opacity=".68">${esc(metaText)}</text>
  <text x="330" y="${metaY}" text-anchor="end" font-family="${SANS}" font-size="9.4" font-weight="700" letter-spacing=".8" fill="${p.ink}" opacity=".8">${esc(ratingText)}</text>
</svg>`;
}

function buildBackdropSvg(show) {
  const { palette: p, motif } = resolveArt(show);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg[0]}"/>
      <stop offset=".52" stop-color="${p.bg[1]}"/>
      <stop offset="1" stop-color="${p.bg[2]}"/>
    </linearGradient>
    <radialGradient id="glow" cx=".72" cy=".38" r=".62">
      <stop offset="0" stop-color="${p.accent}" stop-opacity=".55"/>
      <stop offset="1" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="1.4" fill="${p.ink}" opacity=".1"/>
    </pattern>
  </defs>
  <rect width="900" height="600" fill="url(#bg)"/>
  <rect width="900" height="600" fill="url(#glow)"/>
  <rect width="900" height="600" fill="url(#dots)" opacity=".55"/>
  <circle cx="115" cy="94" r="150" fill="${p.accent}" opacity=".14"/>
  <circle cx="862" cy="520" r="190" fill="${p.accent2}" opacity=".22"/>
  <g transform="translate(296 -8) scale(1.66)">${renderMotif(motif, p)}</g>
  ${sparkle(120, 180, 14, p.accent, 0.75)}
  ${sparkle(820, 120, 18, p.accent, 0.8)}
  ${sparkle(760, 430, 10, p.accent, 0.65)}
</svg>`;
}

const posterCache = new Map();
const backdropCache = new Map();

function toDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getPoster(show) {
  if (!show) return '';
  const key = `${show.id ?? show.title}`;
  if (!posterCache.has(key)) {
    posterCache.set(key, toDataUri(buildPosterSvg(show)));
  }
  return posterCache.get(key);
}

export function getBackdrop(show) {
  if (!show) return '';
  const key = `${show.id ?? show.title}`;
  if (!backdropCache.has(key)) {
    backdropCache.set(key, toDataUri(buildBackdropSvg(show)));
  }
  return backdropCache.get(key);
}

// 数据源提供的远程海报优先，加载失败时自动露出下层的本地插画背景
export function getBackdropLayers(show) {
  const fallback = getBackdrop(show);
  if (show?.remotePoster && show.remotePoster !== fallback) {
    return `url("${show.remotePoster}"), url("${fallback}")`;
  }
  return `url("${fallback}")`;
}

export function getArtMotif(show) {
  return resolveArt(show).motif;
}
