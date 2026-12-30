// ZWL · 记录页 3D 立体恶魔娘（圆润软萌的立体渲染感，类似 DeepSeek 吉祥物的可爱风格）
// 纯 SVG 渐变 + 高光 + 阴影绘制，支持说话时张嘴、眼睛发光与漂浮动画

export default function DemonMascot3D({ speaking = false, className = '' }) {
  return (
    <svg
      className={`demon-mascot ${speaking ? 'is-speaking' : ''} ${className}`.trim()}
      viewBox="0 0 360 360"
      role="img"
      aria-label="3D 立体恶魔娘形象"
    >
      <defs>
        <radialGradient id="dm3d-bg-glow" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#FFE3F1" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#C9B6FF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#8B7BFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="dm3d-skin" cx="38%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#FFF6F0" />
          <stop offset="52%" stopColor="#FFE3D6" />
          <stop offset="82%" stopColor="#FFC7C2" />
          <stop offset="100%" stopColor="#F2A6B4" />
        </radialGradient>
        <radialGradient id="dm3d-skin-shade" cx="62%" cy="82%" r="70%">
          <stop offset="0%" stopColor="#F7B7BE" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#F7B7BE" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dm3d-hair" x1="18%" y1="0%" x2="86%" y2="100%">
          <stop offset="0%" stopColor="#B79BFF" />
          <stop offset="35%" stopColor="#7A5CE6" />
          <stop offset="72%" stopColor="#5334B8" />
          <stop offset="100%" stopColor="#331C86" />
        </linearGradient>
        <linearGradient id="dm3d-hair-shine" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="dm3d-horn" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE7B8" />
          <stop offset="45%" stopColor="#FFB3C9" />
          <stop offset="100%" stopColor="#C66BFF" />
        </linearGradient>
        <linearGradient id="dm3d-wing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6E4BD6" />
          <stop offset="60%" stopColor="#40218F" />
          <stop offset="100%" stopColor="#25125C" />
        </linearGradient>
        <linearGradient id="dm3d-dress" x1="20%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stopColor="#8C6BFF" />
          <stop offset="38%" stopColor="#5B37C7" />
          <stop offset="78%" stopColor="#3A1E93" />
          <stop offset="100%" stopColor="#231056" />
        </linearGradient>
        <linearGradient id="dm3d-dress-trim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE3F1" />
          <stop offset="55%" stopColor="#FF9EC7" />
          <stop offset="100%" stopColor="#FF6FA8" />
        </linearGradient>
        <radialGradient id="dm3d-eye" cx="42%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#FFD7EC" />
          <stop offset="38%" stopColor="#C65CF0" />
          <stop offset="78%" stopColor="#6A2FC9" />
          <stop offset="100%" stopColor="#2B1164" />
        </radialGradient>
        <radialGradient id="dm3d-cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF86A6" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FF86A6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dm3d-tail" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF9EC7" />
          <stop offset="100%" stopColor="#7A4BE0" />
        </linearGradient>
        <radialGradient id="dm3d-belly" cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFF2F8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#E6C9FF" stopOpacity="0.25" />
        </radialGradient>
        <radialGradient id="dm3d-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4B2A8C" stopOpacity="0.38" />
          <stop offset="70%" stopColor="#4B2A8C" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#4B2A8C" stopOpacity="0" />
        </radialGradient>
        <filter id="dm3d-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id="dm3d-gloss" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#5B2FA8" floodOpacity="0.32" />
        </filter>
      </defs>

      <circle cx="180" cy="164" r="156" fill="url(#dm3d-bg-glow)" />

      <g className="demon-mascot__float">
        {/* 底部立体投影 */}
        <ellipse cx="180" cy="332" rx="98" ry="16" fill="url(#dm3d-shadow)" className="demon-mascot__shadow" />

        {/* 小恶魔翅膀与尾巴（后层） */}
        <g className="demon-mascot__wings">
          <path
            d="M98 196 C58 168 40 128 46 96 C68 112 86 112 104 102 C96 126 104 146 122 156 C108 166 102 182 106 198 Z"
            fill="url(#dm3d-wing)"
            opacity="0.92"
          />
          <path
            d="M96 178 C68 156 56 128 58 108 C72 120 86 122 98 116 C92 134 98 148 110 156 Z"
            fill="#FFB3D9"
            opacity="0.35"
          />
          <path
            d="M262 196 C302 168 320 128 314 96 C292 112 274 112 256 102 C264 126 256 146 238 156 C252 166 258 182 254 198 Z"
            fill="url(#dm3d-wing)"
            opacity="0.92"
          />
          <path
            d="M264 178 C292 156 304 128 302 108 C288 120 274 122 262 116 C268 134 262 148 250 156 Z"
            fill="#FFB3D9"
            opacity="0.35"
          />
        </g>
        <path
          d="M250 262 C300 268 320 232 306 204 C320 236 296 250 262 240 Z"
          fill="url(#dm3d-tail)"
        />
        <path
          d="M306 204 l16 -14 4 22 -20 8 z"
          fill="#FF8FC0"
          stroke="#FFE3F1"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* 圆滚滚的身体（立体蓬蓬裙） */}
        <g filter="url(#dm3d-gloss)">
          <path
            d="M132 214 C118 244 112 286 124 312 C146 328 214 328 236 312 C248 286 242 244 228 214 Z"
            fill="url(#dm3d-dress)"
          />
          <path
            d="M142 226 C136 252 134 286 140 306 C160 314 200 314 220 306 C226 286 224 252 218 226 Z"
            fill="url(#dm3d-belly)"
            opacity="0.55"
          />
          {/* 裙摆荷叶边 */}
          <path
            d="M118 306 C132 292 150 316 168 304 C186 292 204 316 222 304 C236 294 246 304 242 314 C214 332 146 332 118 314 Z"
            fill="url(#dm3d-dress-trim)"
          />
          <path d="M132 286 C132 296 138 304 148 306" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* 胸口小蝙蝠结 */}
          <g transform="translate(180 236)">
            <path d="M0 0 C-12 -12 -30 -12 -34 -2 C-24 -4 -18 2 -14 6 C-10 2 -4 4 0 10 Z" fill="#FFD36E" />
            <path d="M0 0 C12 -12 30 -12 34 -2 C24 -4 18 2 14 6 C10 2 4 4 0 10 Z" fill="#FFD36E" />
            <circle cx="0" cy="4" r="7" fill="#FFE8A8" />
            <circle cx="-2" cy="2" r="2.4" fill="#FFFFFF" opacity="0.85" />
          </g>
          {/* 小短手 */}
          <ellipse cx="118" cy="252" rx="16" ry="20" fill="url(#dm3d-skin)" transform="rotate(24 118 252)" />
          <ellipse cx="242" cy="252" rx="16" ry="20" fill="url(#dm3d-skin)" transform="rotate(-24 242 252)" />
          <ellipse cx="114" cy="246" rx="6" ry="9" fill="#FFFFFF" opacity="0.4" />
          <ellipse cx="246" cy="246" rx="6" ry="9" fill="#FFFFFF" opacity="0.4" />
        </g>

        {/* 圆润大头（3D 立体光泽） */}
        <g filter="url(#dm3d-gloss)">
          {/* 后发 */}
          <path
            d="M78 156 C66 214 86 254 104 268 C112 242 108 226 122 214 C168 232 224 222 250 200 C262 234 258 252 268 262 C292 222 296 180 280 150 Z"
            fill="url(#dm3d-hair)"
          />
          {/* 两只弯弯小恶魔角 */}
          <g>
            <path d="M112 86 C96 56 102 30 124 20 C124 42 136 58 150 68 Z" fill="url(#dm3d-horn)" />
            <path d="M120 78 C112 56 116 42 126 34 C126 50 132 60 140 68 Z" fill="#FFFFFF" opacity="0.45" />
            <path d="M248 86 C264 56 258 30 236 20 C236 42 224 58 210 68 Z" fill="url(#dm3d-horn)" />
            <path d="M240 78 C248 56 244 42 234 34 C234 50 228 60 220 68 Z" fill="#FFFFFF" opacity="0.45" />
          </g>
          {/* 脸颊 */}
          <ellipse cx="180" cy="170" rx="92" ry="86" fill="url(#dm3d-skin)" />
          <ellipse cx="180" cy="176" rx="86" ry="78" fill="url(#dm3d-skin-shade)" />
          {/* 高光 */}
          <ellipse cx="138" cy="112" rx="34" ry="20" fill="#FFFFFF" opacity="0.5" transform="rotate(-24 138 112)" filter="url(#dm3d-soft)" />
          <ellipse cx="248" cy="210" rx="18" ry="10" fill="#FFFFFF" opacity="0.3" transform="rotate(30 248 210)" filter="url(#dm3d-soft)" />

          {/* 齐刘海 + 侧发 */}
          <path
            d="M88 148 C80 96 114 70 152 68 C166 50 196 50 210 68 C248 70 280 96 272 148 C262 122 246 112 228 120 C214 100 196 100 186 118 C174 100 154 100 140 120 C122 112 100 124 88 148 Z"
            fill="url(#dm3d-hair)"
          />
          <path
            d="M124 92 C150 76 188 70 220 82 C200 78 168 82 142 96 Z"
            fill="url(#dm3d-hair-shine)"
            className="demon-mascot__shine"
          />
          <path d="M102 132 C92 188 98 224 112 240 C120 214 118 186 122 160 Z" fill="url(#dm3d-hair)" />
          <path d="M258 132 C268 188 262 224 248 240 C240 214 242 186 238 160 Z" fill="url(#dm3d-hair)" />
          <path d="M108 150 C102 186 106 212 114 226" stroke="#D9C8FF" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />
          <path d="M252 150 C258 186 254 212 246 226" stroke="#D9C8FF" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.5" />

          {/* 大眼睛（带立体高光） */}
          <g className="demon-mascot__eyes">
            <ellipse cx="150" cy="152" rx="22" ry="27" fill="#2A1259" opacity="0.2" />
            <ellipse cx="150" cy="150" rx="20" ry="25" fill="url(#dm3d-eye)" />
            <ellipse cx="150" cy="140" rx="14" ry="12" fill="#FFFFFF" opacity="0.32" />
            <circle cx="142" cy="140" r="6.4" fill="#FFFFFF" opacity="0.95" />
            <circle cx="158" cy="160" r="3" fill="#FFFFFF" opacity="0.75" />
            <path d="M128 134 C136 124 164 124 172 134" stroke="#3A1C78" strokeWidth="4" strokeLinecap="round" fill="none" />
            <ellipse cx="210" cy="152" rx="22" ry="27" fill="#2A1259" opacity="0.2" />
            <ellipse cx="210" cy="150" rx="20" ry="25" fill="url(#dm3d-eye)" />
            <ellipse cx="210" cy="140" rx="14" ry="12" fill="#FFFFFF" opacity="0.32" />
            <circle cx="202" cy="140" r="6.4" fill="#FFFFFF" opacity="0.95" />
            <circle cx="218" cy="160" r="3" fill="#FFFFFF" opacity="0.75" />
            <path d="M188 134 C196 124 224 124 232 134" stroke="#3A1C78" strokeWidth="4" strokeLinecap="round" fill="none" />
          </g>

          {/* 腮红 */}
          <ellipse cx="120" cy="182" rx="18" ry="10" fill="url(#dm3d-cheek)" />
          <ellipse cx="240" cy="182" rx="18" ry="10" fill="url(#dm3d-cheek)" />

          {/* 小嘴巴：说话时张嘴发光 */}
          {speaking ? (
            <g className="demon-mascot__mouth demon-mascot__mouth--open">
              <ellipse cx="180" cy="192" rx="12" ry="14" fill="#5B1E4A" />
              <ellipse cx="180" cy="196" rx="8" ry="8" fill="#FF7FA8" />
              <path d="M168 184 l6 6 5 -6 z" fill="#FFFFFF" />
              <path d="M192 184 l-6 6 -5 -6 z" fill="#FFFFFF" />
            </g>
          ) : (
            <g className="demon-mascot__mouth">
              <path
                d="M166 188 C172 198 188 198 194 188 C190 202 170 202 166 188 Z"
                fill="#B23A6A"
              />
              <path d="M172 190 l4 5 4 -5 z" fill="#FFFFFF" />
            </g>
          )}

          {/* 小虎牙与恶魔小标记 */}
          <path d="M286 106 l4.6 10 10.4 1.4 -7.8 7.2 2.2 10.2 -9.4 -5.2 -9.4 5.2 2.2 -10.2 -7.8 -7.2 10.4 -1.4 z" fill="#FFD36E" opacity="0.95" />
        </g>

        {/* 漂浮光点 */}
        <g className="demon-mascot__sparkles">
          <circle cx="66" cy="148" r="5" fill="#FFB3D9" opacity="0.9" />
          <circle cx="306" cy="132" r="4" fill="#B8D8FF" opacity="0.9" />
          <path d="M58 226 l2.6 6.6 6.6 2.6 -6.6 2.6 -2.6 6.6 -2.6 -6.6 -6.6 -2.6 6.6 -2.6z" fill="#FFD36E" opacity="0.9" />
          <path d="M318 214 l2.2 5.6 5.6 2.2 -5.6 2.2 -2.2 5.6 -2.2 -5.6 -5.6 -2.2 5.6 -2.2z" fill="#FF9EC7" opacity="0.9" />
        </g>
      </g>
    </svg>
  );
}
