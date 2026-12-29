import { useId } from 'react';

// ZWL 连笔字标：Z → W → L 一笔连写，带一条收尾飞白
export default function ZwlLogo({ className = '', title = 'ZWL', decorative = false, ...rest }) {
  const rawId = useId();
  const gradientId = `zwl-gradient-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const a11y = decorative
    ? { 'aria-hidden': 'true' }
    : { role: 'img', 'aria-label': title };

  return (
    <svg
      className={`zwl-logo ${className}`.trim()}
      viewBox="0 0 204 78"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...a11y}
      {...rest}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="12"
          y1="12"
          x2="192"
          y2="68"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="var(--primary, #FF8FAE)" />
          <stop offset="0.52" stopColor="var(--primary, #FF8FAE)" />
          <stop offset="1" stopColor="var(--secondary, #7FB1FF)" />
        </linearGradient>
      </defs>
      <path
        className="zwl-logo__stroke"
        d="M14 24 C30 12 58 10 78 18 C66 30 46 48 25 61 C45 66 66 64 88 55 C90 42 94 28 100 15 C103 29 107 45 113 60 C118 44 123 28 130 14 C133 29 138 45 145 59 C148 47 152 30 159 14 C154 33 149 51 151 60 C160 65 172 63 188 47"
        stroke={`url(#${gradientId})`}
        strokeWidth="7.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M34 71 C64 76 106 73 142 65"
        stroke={`url(#${gradientId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}
