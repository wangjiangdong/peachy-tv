export default function AnimeGirl({ className = '' }) {
  return (
    <svg
      className={`anime-girl ${className}`.trim()}
      viewBox="0 0 280 260"
      role="presentation"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ag-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C7B2FF" />
          <stop offset="55%" stopColor="#9C7CF4" />
          <stop offset="100%" stopColor="#7B5CE0" />
        </linearGradient>
        <linearGradient id="ag-hair-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8E6FE8" />
          <stop offset="100%" stopColor="#6C4FD1" />
        </linearGradient>
        <linearGradient id="ag-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF3EE" />
          <stop offset="100%" stopColor="#FFE1D8" />
        </linearGradient>
        <linearGradient id="ag-eye" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5B3FC4" />
          <stop offset="55%" stopColor="#9A7BF0" />
          <stop offset="100%" stopColor="#FFB7E0" />
        </linearGradient>
        <linearGradient id="ag-outfit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E7D9FF" />
        </linearGradient>
        <linearGradient id="ag-headphone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFB3D9" />
          <stop offset="100%" stopColor="#9B7BFF" />
        </linearGradient>
        <radialGradient id="ag-glow" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#FFD7F0" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#CDB8FF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="140" cy="128" r="118" fill="url(#ag-glow)" />

      {/* 漂浮音符与星星 */}
      <g className="anime-girl__float">
        <g transform="translate(20 62)">
          <circle cx="10" cy="34" r="6" fill="#8B6FF0" />
          <rect x="14" y="4" width="2.8" height="30" rx="1.4" fill="#8B6FF0" />
          <path d="M16 4 C28 6 30 16 24 22 C25 14 21 10 16 10 Z" fill="#8B6FF0" />
        </g>
        <g transform="translate(232 36) rotate(12)">
          <circle cx="8" cy="32" r="5.5" fill="#FF8FBF" />
          <circle cx="26" cy="27" r="5.5" fill="#FF8FBF" />
          <rect x="12" y="6" width="2.6" height="26" rx="1.3" fill="#FF8FBF" />
          <rect x="30" y="2" width="2.6" height="25" rx="1.3" fill="#FF8FBF" />
          <path d="M12 6 L33 2 L33 10 L12 14 Z" fill="#FF8FBF" />
        </g>
        <g transform="translate(238 156) rotate(-10)">
          <circle cx="8" cy="30" r="5" fill="#8FC7FF" />
          <rect x="12" y="4" width="2.4" height="26" rx="1.2" fill="#8FC7FF" />
          <path d="M14 4 C25 6 27 14 22 20 C23 13 19 10 14 10 Z" fill="#8FC7FF" />
        </g>
        <path d="M40 132 l3.4 9.2 9.2 3.4 -9.2 3.4 -3.4 9.2 -3.4 -9.2 -9.2 -3.4 9.2 -3.4z" fill="#FFD36E" />
        <path d="M246 94 l2.6 7 7 2.6 -7 2.6 -2.6 7 -2.6 -7 -7 -2.6 7 -2.6z" fill="#B79CFF" />
        <path d="M52 86 l2 5.4 5.4 2 -5.4 2 -2 5.4 -2 -5.4 -5.4 -2 5.4 -2z" fill="#FF9ECF" opacity="0.85" />
        <circle cx="236" cy="118" r="3" fill="#FFC7E3" />
        <circle cx="46" cy="176" r="3.4" fill="#B8E0FF" />
      </g>

      {/* 后发 */}
      <path
        d="M58 112 C42 154 46 218 76 242 C96 250 184 250 204 242 C234 218 238 154 222 112 Z"
        fill="url(#ag-hair-deep)"
      />
      <path d="M76 210 C80 228 92 240 104 244 C96 228 92 212 92 196 Z" fill="#B49BFF" opacity="0.35" />

      {/* 猫耳 */}
      <path d="M82 86 L56 28 Q53 20 62 24 L114 54 Z" fill="url(#ag-hair)" />
      <path d="M84 76 L67 40 Q66 36 71 38 L102 56 Z" fill="#FFC2DF" />
      <path d="M198 86 L224 28 Q227 20 218 24 L166 54 Z" fill="url(#ag-hair)" />
      <path d="M196 76 L213 40 Q214 36 209 38 L178 56 Z" fill="#FFC2DF" />
      <circle cx="67" cy="43" r="2.2" fill="#FFFFFF" opacity="0.8" />
      <circle cx="213" cy="43" r="2.2" fill="#FFFFFF" opacity="0.8" />

      {/* 肩膀与衣服 */}
      <rect x="128" y="170" width="24" height="20" rx="10" fill="#FFDCD2" />
      <path
        d="M82 210 C86 188 106 178 127 178 L153 178 C174 178 194 188 198 210 L208 252 L72 252 Z"
        fill="url(#ag-outfit)"
      />
      <path d="M86 204 C96 196 110 192 126 192 L154 192 C170 192 184 196 194 204" fill="none" stroke="#CBB8FF" strokeWidth="4" strokeLinecap="round" />
      <path d="M127 178 L140 202 L153 178" fill="none" stroke="#9B7BFF" strokeWidth="3.4" strokeLinejoin="round" />
      <path
        d="M140 202 C131 193 121 197 126 206 C131 211 137 208 140 205 C143 208 149 211 154 206 C159 197 149 193 140 202 Z"
        fill="#FF8FBF"
      />
      <circle cx="140" cy="202" r="3.2" fill="#FFD1E6" />
      <path d="M100 224 C108 232 118 238 128 240" fill="none" stroke="#E4D6FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M180 224 C172 232 162 238 152 240" fill="none" stroke="#E4D6FF" strokeWidth="3" strokeLinecap="round" />

      {/* 脸 */}
      <ellipse cx="140" cy="126" rx="57" ry="55" fill="url(#ag-skin)" />
      <ellipse cx="100" cy="149" rx="10" ry="5" fill="#FF9EB8" opacity="0.55" />
      <ellipse cx="180" cy="149" rx="10" ry="5" fill="#FF9EB8" opacity="0.55" />

      {/* 眼睛 */}
      <g>
        <ellipse cx="116" cy="133" rx="13" ry="15" fill="#FFFFFF" />
        <ellipse cx="116" cy="134" rx="10" ry="12.5" fill="url(#ag-eye)" />
        <ellipse cx="116" cy="136" rx="4.4" ry="7" fill="#3D2B78" />
        <circle cx="112" cy="128" r="4.2" fill="#FFFFFF" />
        <circle cx="120" cy="140" r="2" fill="#FFFFFF" opacity="0.75" />
        <path d="M101 127 C105 114 127 113 131 128" fill="none" stroke="#4B3677" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M131 123 L135 126" stroke="#4B3677" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="164" cy="133" rx="13" ry="15" fill="#FFFFFF" />
        <ellipse cx="164" cy="134" rx="10" ry="12.5" fill="url(#ag-eye)" />
        <ellipse cx="164" cy="136" rx="4.4" ry="7" fill="#3D2B78" />
        <circle cx="160" cy="128" r="4.2" fill="#FFFFFF" />
        <circle cx="168" cy="140" r="2" fill="#FFFFFF" opacity="0.75" />
        <path d="M149 128 C153 113 175 114 179 127" fill="none" stroke="#4B3677" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M149 123 L145 126" stroke="#4B3677" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* 嘴 */}
      <path d="M133 152 Q137 157 140 152 Q143 157 147 152" fill="none" stroke="#C26B86" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* 刘海与侧发 */}
      <path
        d="M80 122 C73 88 102 62 140 62 C178 62 207 88 200 122 C190 100 174 88 158 82 C150 99 132 105 118 94 C106 101 91 110 80 122 Z"
        fill="url(#ag-hair)"
      />
      <path d="M80 110 C67 146 72 186 86 208 C91 178 86 142 93 114 Z" fill="url(#ag-hair)" />
      <path d="M200 110 C213 146 208 186 194 208 C189 178 194 142 187 114 Z" fill="url(#ag-hair)" />
      <path d="M112 72 C130 64 154 64 172 72" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
      <path d="M78 154 C76 174 80 192 88 204" fill="none" stroke="#C9B4FF" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
      <path d="M202 154 C204 174 200 192 192 204" fill="none" stroke="#C9B4FF" strokeWidth="3" strokeLinecap="round" opacity="0.5" />

      {/* 猫耳耳机 */}
      <path d="M78 114 C76 64 204 64 202 114" fill="none" stroke="url(#ag-headphone)" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="75" cy="128" rx="16" ry="24" fill="url(#ag-headphone)" />
      <ellipse cx="75" cy="128" rx="8.5" ry="14" fill="#FFFFFF" opacity="0.5" />
      <ellipse cx="205" cy="128" rx="16" ry="24" fill="url(#ag-headphone)" />
      <ellipse cx="205" cy="128" rx="8.5" ry="14" fill="#FFFFFF" opacity="0.5" />
      <path d="M75 119 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2z" fill="#FF8FBF" />
      <path d="M205 119 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2z" fill="#FF8FBF" />

      {/* 发饰星星 */}
      <path d="M196 96 l3.4 8 8 3.4 -8 3.4 -3.4 8 -3.4 -8 -8 -3.4 8 -3.4z" fill="#FFE27A" />
      <circle cx="196" cy="107" r="2.2" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}
