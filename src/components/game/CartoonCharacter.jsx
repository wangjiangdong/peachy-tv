import { getHair, getOutfit } from '../../data/companion';

const SKIN = '#FFE9DF';
const SKIN_SHADE = '#FFD5C6';
const INK = '#3B2F4A';
const BLUSH = '#FF9EB8';

function HeartShape({ x, y, scale = 1, color = '#FF5C8A', className = '' }) {
  return (
    <path
      className={className}
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M0 6 C-1 2 -8 -1 -8 -6 C-8 -11 -2 -13 0 -8 C2 -13 8 -11 8 -6 C8 -1 1 2 0 6 Z"
      fill={color}
    />
  );
}

function renderHairBack(hair) {
  const { color, shade, ribbon, id } = hair;
  switch (id) {
    case 'twintails':
      return (
        <g>
          <ellipse cx="48" cy="196" rx="25" ry="54" fill={shade} transform="rotate(9 48 196)" />
          <ellipse cx="212" cy="196" rx="25" ry="54" fill={shade} transform="rotate(-9 212 196)" />
          <ellipse cx="50" cy="188" rx="13" ry="36" fill={color} transform="rotate(9 50 188)" opacity="0.85" />
          <ellipse cx="210" cy="188" rx="13" ry="36" fill={color} transform="rotate(-9 210 188)" opacity="0.85" />
          <circle cx="66" cy="148" r="9" fill={ribbon} />
          <circle cx="194" cy="148" r="9" fill={ribbon} />
          <ellipse cx="130" cy="138" rx="80" ry="82" fill={shade} />
        </g>
      );
    case 'long':
      return (
        <g>
          <path d="M54 132 C44 240 64 338 130 340 C196 338 216 240 206 132 Z" fill={shade} />
          <path d="M64 150 C60 238 76 314 130 324 C184 314 200 238 196 150 Z" fill={color} opacity="0.55" />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={color} />
        </g>
      );
    case 'short':
      return (
        <g>
          <path d="M56 130 C50 190 68 220 92 222 L168 222 C192 220 210 190 204 130 Z" fill={shade} />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={color} />
        </g>
      );
    case 'bun':
      return (
        <g>
          <circle cx="86" cy="56" r="27" fill={color} />
          <circle cx="174" cy="56" r="27" fill={color} />
          <circle cx="80" cy="50" r="10" fill="#FFFFFF" opacity="0.28" />
          <circle cx="168" cy="50" r="10" fill="#FFFFFF" opacity="0.28" />
          <circle cx="74" cy="68" r="7" fill={ribbon} />
          <circle cx="186" cy="68" r="7" fill={ribbon} />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={shade} />
        </g>
      );
    case 'curly':
      return (
        <g>
          <circle cx="52" cy="152" r="30" fill={shade} />
          <circle cx="42" cy="200" r="27" fill={shade} />
          <circle cx="54" cy="246" r="24" fill={shade} />
          <circle cx="208" cy="152" r="30" fill={shade} />
          <circle cx="218" cy="200" r="27" fill={shade} />
          <circle cx="206" cy="246" r="24" fill={shade} />
          <circle cx="48" cy="190" r="18" fill={color} opacity="0.8" />
          <circle cx="212" cy="190" r="18" fill={color} opacity="0.8" />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={color} />
        </g>
      );
    case 'bunny':
      return (
        <g>
          <circle cx="86" cy="56" r="30" fill={color} />
          <circle cx="174" cy="56" r="30" fill={color} />
          <circle cx="78" cy="50" r="16" fill="#FFFFFF" opacity="0.22" />
          <circle cx="166" cy="50" r="16" fill="#FFFFFF" opacity="0.22" />
          <circle cx="72" cy="76" r="8" fill={ribbon} />
          <circle cx="188" cy="76" r="8" fill={ribbon} />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={shade} />
        </g>
      );
    case 'bob':
      return (
        <g>
          <path d="M54 132 C48 186 64 214 90 218 L170 218 C196 214 212 186 206 132 Z" fill={shade} />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={color} />
        </g>
      );
    case 'braid':
      return (
        <g>
          <path d="M56 132 C48 232 66 318 130 322 C194 318 212 232 204 132 Z" fill={shade} />
          <ellipse cx="130" cy="138" rx="82" ry="84" fill={color} />
          <circle cx="210" cy="212" r="14" fill={shade} />
          <circle cx="216" cy="240" r="13" fill={color} />
          <circle cx="212" cy="266" r="12" fill={shade} />
          <circle cx="215" cy="290" r="10" fill={color} />
          <circle cx="215" cy="304" r="7" fill={ribbon} />
        </g>
      );
    default:
      return <ellipse cx="130" cy="138" rx="82" ry="84" fill={shade} />;
  }
}

function renderHairFront(hair) {
  const { color, id } = hair;
  return (
    <g>
      {/* 刘海 */}
      <path
        d="M60 138 C56 84 86 56 130 56 C174 56 204 84 200 138 C192 112 180 102 164 110 C152 92 138 92 132 106 C124 92 108 94 98 112 C84 104 70 114 60 138 Z"
        fill={color}
      />
      <path d="M84 86 Q110 66 142 68" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.35" />
      {/* 侧发 */}
      <path d="M60 130 Q54 170 68 196 Q74 166 76 138 Z" fill={color} />
      <path d="M200 130 Q206 170 192 196 Q186 166 184 138 Z" fill={color} />
      {id === 'bob' && (
        <path d="M130 58 Q124 34 142 28 Q136 44 142 58 Z" fill={color} />
      )}
      {id === 'twintails' && (
        <g>
          <PathBow x={66} y={142} color={hair.ribbon} />
          <PathBow x={194} y={142} color={hair.ribbon} />
        </g>
      )}
      {id === 'braid' && <PathBow x={88} y={68} color={hair.ribbon} small />}
    </g>
  );
}

function PathBow({ x, y, color, small = false }) {
  const s = small ? 0.7 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 L-12 -8 L-12 8 Z" fill={color} />
      <path d="M0 0 L12 -8 L12 8 Z" fill={color} />
      <circle cx="0" cy="0" r="4.5" fill="#FFFFFF" opacity="0.85" />
    </g>
  );
}

function renderEyes(expression) {
  switch (expression) {
    case 'happy':
      return (
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M88 148 Q100 132 112 148" />
          <path d="M148 148 Q160 132 172 148" />
        </g>
      );
    case 'love':
      return (
        <g>
          <HeartShape x={100} y={144} scale={1.5} />
          <HeartShape x={160} y={144} scale={1.5} />
        </g>
      );
    case 'wink':
      return (
        <g>
          <g>
            <ellipse cx="100" cy="144" rx="12" ry="16" fill={INK} />
            <circle cx="95" cy="138" r="4" fill="#FFFFFF" />
            <circle cx="104" cy="151" r="2" fill="#FFFFFF" opacity="0.8" />
          </g>
          <path d="M148 148 Q160 132 172 148" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'angry':
      return (
        <g>
          <path d="M86 126 L114 136" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M174 126 L146 136" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <g>
            <ellipse cx="100" cy="148" rx="11" ry="14" fill={INK} />
            <circle cx="96" cy="143" r="3.5" fill="#FFFFFF" />
          </g>
          <g>
            <ellipse cx="160" cy="148" rx="11" ry="14" fill={INK} />
            <circle cx="156" cy="143" r="3.5" fill="#FFFFFF" />
          </g>
          <path d="M182 116 l-8 8 l8 8 M190 116 l-8 8 l8 8" stroke="#FF6F87" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'sad':
      return (
        <g>
          <g>
            <ellipse cx="100" cy="146" rx="12" ry="15" fill={INK} />
            <circle cx="95" cy="140" r="4" fill="#FFFFFF" />
          </g>
          <g>
            <ellipse cx="160" cy="146" rx="12" ry="15" fill={INK} />
            <circle cx="155" cy="140" r="4" fill="#FFFFFF" />
          </g>
          <path d="M84 128 Q98 133 112 130" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M176 128 Q162 133 148 130" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M169 166 q6 10 0 15 q-6 -5 0 -15 Z" fill="#8FC7FF" />
        </g>
      );
    case 'cool':
      return (
        <g>
          <rect x="80" y="132" width="43" height="24" rx="12" fill="#2C2B3D" />
          <rect x="137" y="132" width="43" height="24" rx="12" fill="#2C2B3D" />
          <path d="M123 141 H137" stroke="#2C2B3D" strokeWidth="5" />
          <path d="M88 140 L100 138" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <path d="M145 140 L157 138" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case 'sleepy':
      return (
        <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M88 146 Q100 154 112 146" />
          <path d="M148 146 Q160 154 172 146" />
          <text x="190" y="104" fontSize="16" fontWeight="800" fill="#9C8FE8" stroke="none">
            z
          </text>
          <text x="204" y="90" fontSize="12" fontWeight="800" fill="#9C8FE8" stroke="none">
            z
          </text>
        </g>
      );
    case 'surprised':
      return (
        <g>
          <circle cx="100" cy="144" r="15" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <circle cx="100" cy="145" r="6" fill={INK} />
          <circle cx="160" cy="144" r="15" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <circle cx="160" cy="145" r="6" fill={INK} />
        </g>
      );
    case 'gentle':
      return (
        <g>
          <g>
            <ellipse cx="100" cy="146" rx="11" ry="14" fill={INK} />
            <circle cx="96" cy="141" r="3.5" fill="#FFFFFF" />
          </g>
          <g>
            <ellipse cx="160" cy="146" rx="11" ry="14" fill={INK} />
            <circle cx="156" cy="141" r="3.5" fill="#FFFFFF" />
          </g>
          <path d="M86 132 Q100 126 112 132" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
          <path d="M174 132 Q160 126 148 132" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
        </g>
      );
    case 'shy':
      return (
        <g>
          <g>
            <ellipse cx="100" cy="146" rx="11" ry="14" fill={INK} />
            <circle cx="96" cy="141" r="3.5" fill="#FFFFFF" />
            <path d="M111 138 l6 -4" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          </g>
          <g>
            <ellipse cx="160" cy="146" rx="11" ry="14" fill={INK} />
            <circle cx="156" cy="141" r="3.5" fill="#FFFFFF" />
            <path d="M149 138 l-6 -4" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        </g>
      );
    default:
      return (
        <g>
          <g>
            <ellipse cx="100" cy="144" rx="12" ry="16" fill={INK} />
            <circle cx="95" cy="138" r="4.2" fill="#FFFFFF" />
            <circle cx="104" cy="151" r="2.2" fill="#FFFFFF" opacity="0.85" />
          </g>
          <g>
            <ellipse cx="160" cy="144" rx="12" ry="16" fill={INK} />
            <circle cx="155" cy="138" r="4.2" fill="#FFFFFF" />
            <circle cx="164" cy="151" r="2.2" fill="#FFFFFF" opacity="0.85" />
          </g>
        </g>
      );
  }
}

function renderMouth(expression, speaking) {
  if (speaking) {
    return <ellipse className="char-mouth char-mouth--talk" cx="130" cy="171" rx="9.5" ry="8" fill="#C04E6E" />;
  }
  switch (expression) {
    case 'love':
      return <ellipse cx="130" cy="170" rx="9" ry="7" fill="#C04E6E" />;
    case 'wink':
      return (
        <path d="M116 165 Q123 173 130 165 Q137 173 144 165" stroke="#8C4B5E" strokeWidth="4" strokeLinecap="round" fill="none" />
      );
    case 'angry':
      return <path d="M119 172 Q130 162 141 172" stroke="#8C4B5E" strokeWidth="4" strokeLinecap="round" fill="none" />;
    case 'sad':
      return <path d="M120 173 Q130 162 140 173" stroke="#8C4B5E" strokeWidth="4" strokeLinecap="round" fill="none" />;
    case 'cool':
      return <path d="M118 166 Q134 176 147 162" stroke="#8C4B5E" strokeWidth="4" strokeLinecap="round" fill="none" />;
    case 'sleepy':
      return <ellipse cx="130" cy="170" rx="4" ry="4.5" fill="#C04E6E" />;
    case 'surprised':
      return <circle cx="130" cy="171" r="6.5" fill="#C04E6E" />;
    default:
      return <path d="M118 164 Q130 176 142 164" stroke="#8C4B5E" strokeWidth="4" strokeLinecap="round" fill="none" />;
  }
}

function renderAccessoryBack(accessory) {
  if (accessory === 'angel') {
    return (
      <g opacity="0.95">
        <path d="M74 236 C34 208 18 244 36 272 C46 288 64 292 80 282 Z" fill="#FFFFFF" stroke="#D8E8FF" strokeWidth="3" />
        <path d="M186 236 C226 208 242 244 224 272 C214 288 196 292 180 282 Z" fill="#FFFFFF" stroke="#D8E8FF" strokeWidth="3" />
      </g>
    );
  }
  if (accessory === 'demon') {
    return (
      <g>
        <path d="M78 240 C42 220 26 252 40 278 C48 292 66 292 82 282 Z" fill="#8B6BC4" />
        <path d="M182 240 C218 220 234 252 220 278 C212 292 194 292 178 282 Z" fill="#8B6BC4" />
        <path d="M204 286 C224 298 224 316 212 318 C206 304 196 300 188 296 Z" fill="#8B6BC4" />
      </g>
    );
  }
  return null;
}

function renderAccessoryFront(accessory) {
  if (accessory === 'angel') {
    return <ellipse cx="130" cy="42" rx="42" ry="10" fill="none" stroke="#FFD66B" strokeWidth="7" />;
  }
  if (accessory === 'demon') {
    return (
      <g>
        <path d="M86 78 Q72 46 94 36 Q102 56 112 68 Z" fill="#8B6BC4" />
        <path d="M174 78 Q188 46 166 36 Q158 56 148 68 Z" fill="#8B6BC4" />
        <path d="M90 62 Q82 48 92 42" stroke="#FFB7D6" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M170 62 Q178 48 168 42" stroke="#FFB7D6" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
    );
  }
  return null;
}

function renderLegsAndShoes(shoesId) {
  const leg = '#FFE4D8';
  const legs = (
    <g>
      <rect x="104" y="286" width="21" height="54" rx="10" fill={leg} />
      <rect x="135" y="286" width="21" height="54" rx="10" fill={leg} />
    </g>
  );
  let shoes = null;
  switch (shoesId) {
    case 'boots':
      shoes = (
        <g>
          <rect x="98" y="284" width="29" height="66" rx="12" fill="#3D3A4B" />
          <rect x="133" y="284" width="29" height="66" rx="12" fill="#3D3A4B" />
          <rect x="98" y="338" width="31" height="14" rx="7" fill="#2B2836" />
          <rect x="131" y="338" width="31" height="14" rx="7" fill="#2B2836" />
          <path d="M104 300 H121 M137 300 H154" stroke="#FF8FAE" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
      break;
    case 'maryjane':
      shoes = (
        <g>
          <path d="M98 338 Q98 330 108 330 H124 Q134 330 134 340 V348 Q134 354 126 354 H104 Q98 354 98 348 Z" fill="#FF9EBB" />
          <path d="M126 338 Q126 330 136 330 H152 Q162 330 162 340 V348 Q162 354 154 354 H132 Q126 354 126 348 Z" fill="#FF9EBB" />
          <path d="M100 338 H128 M132 338 H160" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <circle cx="114" cy="340" r="3" fill="#FFE08A" />
          <circle cx="146" cy="340" r="3" fill="#FFE08A" />
        </g>
      );
      break;
    case 'clogs':
      shoes = (
        <g>
          <rect x="96" y="342" width="40" height="12" rx="5" fill="#B9855F" />
          <rect x="128" y="342" width="40" height="12" rx="5" fill="#B9855F" />
          <path d="M104 332 H128 M136 332 H160" stroke="#8E5F3F" strokeWidth="4" strokeLinecap="round" />
          <path d="M112 334 Q116 326 122 334 M144 334 Q148 326 154 334" stroke="#FF8FAE" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case 'crystal':
      shoes = (
        <g>
          <path d="M98 338 Q98 328 110 328 H126 Q134 328 134 340 V348 Q134 354 125 354 H104 Q98 354 98 348 Z" fill="#B9E4FF" opacity="0.85" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M126 338 Q126 328 138 328 H154 Q162 328 162 340 V348 Q162 354 153 354 H132 Q126 354 126 348 Z" fill="#B9E4FF" opacity="0.85" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M104 336 l4 -3 M138 336 l4 -3" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
      break;
    case 'bunny':
      shoes = (
        <g>
          <ellipse cx="115" cy="346" rx="21" ry="12" fill="#FFF5FA" stroke="#FFD3E4" strokeWidth="2" />
          <ellipse cx="145" cy="346" rx="21" ry="12" fill="#FFF5FA" stroke="#FFD3E4" strokeWidth="2" />
          <ellipse cx="108" cy="330" rx="5" ry="11" fill="#FFF5FA" stroke="#FFD3E4" strokeWidth="2" />
          <ellipse cx="152" cy="330" rx="5" ry="11" fill="#FFF5FA" stroke="#FFD3E4" strokeWidth="2" />
          <circle cx="112" cy="344" r="3" fill="#FF9EBB" />
          <circle cx="148" cy="344" r="3" fill="#FF9EBB" />
        </g>
      );
      break;
    case 'sneakers':
    default:
      shoes = (
        <g>
          <rect x="96" y="334" width="36" height="20" rx="9" fill="#FFFFFF" stroke="#E7DCEA" strokeWidth="2" />
          <rect x="128" y="334" width="36" height="20" rx="9" fill="#FFFFFF" stroke="#E7DCEA" strokeWidth="2" />
          <path d="M98 350 H130 M132 350 H164" stroke="#FF9EBB" strokeWidth="3" />
          <path d="M106 340 H116 M140 340 H150" stroke="#9CC7FF" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
  }
  return (
    <g>
      {legs}
      {shoes}
    </g>
  );
}

function renderOutfitBody(outfitId) {
  switch (outfitId) {
    case 'jk':
      return (
        <g>
          <path d="M94 212 H166 L172 272 H88 Z" fill="#FFFFFF" />
          <path d="M104 208 L130 236 L156 208 L176 220 L130 258 L84 220 Z" fill="#FF8FAE" />
          <path d="M112 214 L130 236 L148 214 L156 220 L130 248 L104 220 Z" fill="#FFFFFF" opacity="0.9" />
          <path d="M130 240 L116 252 L130 250 L144 252 Z" fill="#FF5C8A" />
          <circle cx="130" cy="242" r="5" fill="#FF5C8A" />
          <path d="M84 268 H176 L196 312 Q130 326 64 312 Z" fill="#FF8FAE" />
          <path d="M98 270 L86 314 M115 270 L108 318 M130 270 V320 M145 270 L152 318 M162 270 L174 314" stroke="#FFD3E2" strokeWidth="2.5" opacity="0.8" />
          <path d="M64 311 Q130 325 196 311" stroke="#FFFFFF" strokeWidth="4" fill="none" opacity="0.8" />
        </g>
      );
    case 'lolita':
      return (
        <g>
          <circle cx="88" cy="228" r="18" fill="#FFC4DC" />
          <circle cx="172" cy="228" r="18" fill="#FFC4DC" />
          <path d="M98 210 H162 L168 264 H92 Z" fill="#FFB0CF" />
          <path d="M90 258 H170 C186 276 198 296 202 314 Q130 336 58 314 C62 296 74 276 90 258 Z" fill="#FFC0DA" />
          <path d="M64 310 Q96 330 130 326 Q164 330 196 310" stroke="#FFE9F2" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M74 296 Q100 312 130 308 Q160 312 186 296" stroke="#FFE1EE" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.9" />
          <path d="M130 258 L114 248 L118 270 Z M130 258 L146 248 L142 270 Z" fill="#FF6F9C" />
          <circle cx="130" cy="258" r="6" fill="#FF6F9C" />
          <circle cx="100" cy="220" r="3" fill="#FFFFFF" opacity="0.8" />
          <circle cx="160" cy="220" r="3" fill="#FFFFFF" opacity="0.8" />
          <circle cx="130" cy="232" r="3" fill="#FFFFFF" opacity="0.8" />
        </g>
      );
    case 'qipao':
      return (
        <g>
          <path d="M96 210 H164 L172 300 Q130 318 88 300 Z" fill="#9ADFD2" />
          <path d="M88 300 Q130 318 172 300" stroke="#7CCFC0" strokeWidth="4" fill="none" />
          <path d="M134 214 Q148 238 160 266" stroke="#FFFFFF" strokeWidth="3" fill="none" opacity="0.8" />
          <circle cx="143" cy="230" r="4" fill="#FFFFFF" />
          <circle cx="152" cy="250" r="4" fill="#FFFFFF" />
          <circle cx="158" cy="268" r="4" fill="#FFFFFF" />
          <rect x="118" y="202" width="24" height="15" rx="5" fill="#B6EDE2" />
          <path d="M118 210 H142" stroke="#7CCFC0" strokeWidth="2.5" />
          <circle cx="108" cy="268" r="4" fill="#FFD3E4" opacity="0.9" />
          <circle cx="120" cy="286" r="3" fill="#FFFFFF" opacity="0.85" />
          <circle cx="154" cy="288" r="3.5" fill="#FFD3E4" opacity="0.9" />
          <circle cx="112" cy="242" r="3" fill="#FFFFFF" opacity="0.75" />
        </g>
      );
    case 'hanfu':
      return (
        <g>
          <path d="M86 256 H174 C190 292 200 322 204 340 Q130 356 56 340 C60 322 70 292 86 256 Z" fill="#B7EFE3" />
          <path d="M92 286 Q130 300 168 286 M80 314 Q130 330 180 314" stroke="#90DDD0" strokeWidth="3.5" fill="none" opacity="0.9" />
          <path d="M94 208 Q130 198 166 208 L178 262 H82 Z" fill="#E8FBF7" />
          <path d="M106 204 L130 244 L154 204" stroke="#7CCFC0" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M112 205 L130 236 L148 205" stroke="#FFFFFF" strokeWidth="3" fill="none" />
          <rect x="84" y="252" width="92" height="14" rx="6" fill="#FF9EBB" />
          <path d="M130 266 L120 286 L130 282 L140 286 Z" fill="#FF9EBB" />
          <circle cx="130" cy="264" r="5" fill="#FF7FA9" />
        </g>
      );
    case 'cool':
      return (
        <g>
          <path d="M90 210 H170 L178 286 H82 Z" fill="#3C3F63" />
          <path d="M82 286 H178 L188 314 H72 Z" fill="#2A2C48" />
          <path d="M96 222 L110 276" stroke="#FF6FA5" strokeWidth="6" strokeLinecap="round" />
          <path d="M166 222 L152 276" stroke="#6FDCFF" strokeWidth="6" strokeLinecap="round" />
          <path d="M130 212 V286" stroke="#DDE4FF" strokeWidth="3" opacity="0.85" />
          <path d="M72 314 H188" stroke="#FF6FA5" strokeWidth="3" />
          <path d="M122 208 Q130 220 138 208" stroke="#DDE4FF" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="152" cy="240" r="5" fill="#FF6FA5" />
          <path d="M158 294 Q172 304 168 314" stroke="#6FDCFF" strokeWidth="3" fill="none" />
        </g>
      );
    case 'angelGown':
      return (
        <g>
          <path d="M100 210 H160 L166 264 H94 Z" fill="#FFFFFF" />
          <path d="M94 260 H166 C184 282 196 304 200 326 Q130 348 60 326 C64 304 76 282 94 260 Z" fill="#FFE9F3" />
          <path d="M66 322 Q98 340 130 336 Q162 340 194 322" stroke="#FFFFFF" strokeWidth="7" fill="none" strokeLinecap="round" />
          <rect x="90" y="254" width="80" height="13" rx="6" fill="#9CC7FF" />
          <path d="M130 267 L118 286 L130 282 L142 286 Z" fill="#9CC7FF" />
          <circle cx="130" cy="264" r="5" fill="#7FB1FF" />
          <circle cx="130" cy="232" r="4" fill="#FFB7CE" />
          <path d="M112 224 Q130 236 148 224" stroke="#FFB7CE" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'demonGown':
      return (
        <g>
          <path d="M98 210 H162 L168 264 H92 Z" fill="#4A3A73" />
          <path d="M92 260 H168 C184 282 196 304 200 326 Q130 346 60 326 C64 304 76 282 92 260 Z" fill="#5C4789" />
          <path d="M68 322 Q98 338 130 334 Q162 338 192 322" stroke="#FF6FA5" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M130 260 L116 250 L120 270 Z M130 260 L144 250 L140 270 Z" fill="#FF6FA5" />
          <circle cx="130" cy="260" r="5.5" fill="#FF6FA5" />
          <path d="M104 214 L130 234 L156 214" stroke="#FF6FA5" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M130 232 L136 238 L130 244 L124 238 Z" fill="#FFB7D6" />
        </g>
      );
    case 'tshirt':
    default:
      return (
        <g>
          <path d="M92 214 Q130 202 168 214 L176 276 Q130 288 84 276 Z" fill="#FFB7CE" />
          <path d="M84 274 H176 L188 306 Q130 318 72 306 Z" fill="#9CC7FF" />
          <ellipse cx="130" cy="212" rx="18" ry="8" fill="#FFFFFF" />
          <path d="M118 244 Q124 236 130 244 Q136 236 142 244 Q136 256 130 258 Q124 256 118 244 Z" fill="#FFFFFF" opacity="0.9" />
          <path d="M72 304 Q130 316 188 304" stroke="#FFFFFF" strokeWidth="3" fill="none" opacity="0.75" />
        </g>
      );
  }
}

function renderArms(outfit) {
  const { id } = outfit;
  let sleeveColor = outfit.color;
  let length = 26;
  let width = 17;
  if (id === 'jk' || id === 'tshirt') sleeveColor = id === 'jk' ? '#FFFFFF' : outfit.color;
  if (id === 'hanfu' || id === 'angelGown' || id === 'demonGown') {
    length = 42;
    width = 27;
  } else if (id === 'qipao') {
    length = 14;
    width = 20;
  } else if (id === 'cool') {
    length = 40;
    width = 21;
  } else if (id === 'lolita') {
    length = 12;
    width = 22;
  }
  const arm = (side) => {
    const sign = side === 'left' ? -1 : 1;
    const sx = 130 + sign * 38;
    const sy = 224;
    const ex = 130 + sign * 64;
    const ey = 280;
    const mx = sx + (ex - sx) * (length / 56);
    const my = sy + (ey - sy) * (length / 56);
    return (
      <g key={side} className={`char-arm char-arm--${side}`}>
        <path d={`M${sx} ${sy} L${ex} ${ey}`} stroke={SKIN_SHADE} strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d={`M${sx} ${sy} L${mx} ${my}`} stroke={sleeveColor} strokeWidth={width} strokeLinecap="round" fill="none" />
        <circle cx={ex} cy={ey} r="7" fill={SKIN} />
      </g>
    );
  };
  return (
    <g>
      {arm('left')}
      {arm('right')}
    </g>
  );
}

export default function CartoonCharacter({
  hair = 'twintails',
  outfit = 'tshirt',
  shoes = 'sneakers',
  expression = 'happy',
  action = 'idle',
  speaking = false,
  accessory = 'none',
  actionKey = 0,
  onClick,
  className = '',
  ariaLabel = '点击或摸摸卡通形象',
  showShadow = true,
}) {
  const hairStyle = getHair(hair);
  const outfitStyle = getOutfit(outfit);
  const blushOpacity = expression === 'shy' || expression === 'love' ? 0.75 : expression === 'angry' ? 0.65 : 0.48;
  const figure = (
    <g
      className="pet-figure"
      key={`${actionKey}-${action}`}
      data-action={action}
      data-expression={expression}
      data-hair={hairStyle.id}
      data-outfit={outfitStyle.id}
      data-shoes={shoes}
    >
      {renderAccessoryBack(accessory)}
      {renderHairBack(hairStyle)}
      {renderLegsAndShoes(shoes)}
      {renderOutfitBody(outfitStyle.id)}
      {renderArms(outfitStyle)}
      <rect x="121" y="188" width="18" height="18" rx="8" fill={SKIN_SHADE} />
      <circle cx="130" cy="138" r="66" fill={SKIN} />
      <ellipse cx="82" cy="164" rx="14" ry="8" fill={BLUSH} opacity={blushOpacity} />
      <ellipse cx="178" cy="164" rx="14" ry="8" fill={BLUSH} opacity={blushOpacity} />
      {renderEyes(expression)}
      {renderMouth(expression, speaking)}
      {renderHairFront(hairStyle)}
      {renderAccessoryFront(accessory)}
    </g>
  );

  return (
    <div
      className={`pet ${onClick ? 'pet--interactive' : ''} ${className}`.trim()}
      data-action={action}
      data-expression={expression}
      data-hair={hairStyle.id}
      data-outfit={outfitStyle.id}
      data-shoes={shoes}
      data-accessory={accessory}
      data-testid="pet-character"
    >
      <button
        type="button"
        className="pet-hit"
        onClick={onClick}
        aria-label={ariaLabel}
        disabled={!onClick}
        tabIndex={onClick ? 0 : -1}
      >
        <svg className="pet-svg" viewBox="0 0 260 380" role="img" aria-label={`卡通形象，当前表情 ${expression}`}>
          {showShadow ? <ellipse className="pet-shadow" cx="130" cy="358" rx="74" ry="15" fill="#6B4E8A" opacity="0.16" /> : null}
          {figure}
        </svg>
      </button>
      {speaking ? (
        <span className="pet-notes" aria-hidden="true">
          <i>♪</i>
          <i>♫</i>
          <i>♪</i>
        </span>
      ) : null}
    </div>
  );
}
