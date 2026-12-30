// Original flat illustrations for Bunk On.
const I = '#211A35', P = '#873EFF', L = '#B8FF45', B = '#3867FF', Y = '#FFE45E', W = '#FFFDF5'
const s = { stroke: I, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

export const Sleeper = ({ className = '' }) => (
  <svg viewBox="0 0 420 330" className={className} role="img" aria-label="A student asleep on a desk while an alarm clock rings">
    <circle cx="215" cy="150" r="128" fill={L} {...s} />
    <path d="M22 70l26-42 26 42z" fill={Y} {...s} />
    <path d="M330 40q14-18 28 0t28 0t28 0" fill="none" {...s} strokeWidth={6} />
    <g fill={I}>{[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={28 + c * 16} cy={140 + r * 16} r="3" />))}</g>
    <path d="M128 244c0-72 38-104 92-104s92 34 98 104z" fill={P} {...s} />
    <path d="M196 148l24 30 24-30" fill="none" {...s} />
    <g transform="rotate(14 190 196)">
      <ellipse cx="190" cy="194" rx="60" ry="52" fill="#FFC9A3" {...s} />
      <path d="M130 190c-6-48 30-70 66-64 34 2 60 24 56 62-14-6-24-20-28-34-20 22-58 34-94 36z" fill={I} {...s} />
      <path d="M162 205q10 9 20 0M205 205q10 9 20 0" fill="none" {...s} />
      <circle cx="194" cy="226" r="7" fill={I} />
      <circle cx="154" cy="222" r="8" fill="#FF8FA8" /><circle cx="234" cy="222" r="8" fill="#FF8FA8" />
    </g>
    <path d="M118 236q50-22 96 6M322 234q-44-20-92 10" fill="none" stroke={I} strokeWidth="30" strokeLinecap="round" />
    <path d="M118 236q50-22 96 6M322 234q-44-20-92 10" fill="none" stroke={P} strokeWidth="22" strokeLinecap="round" />
    <rect x="60" y="248" width="320" height="26" rx="10" fill={B} {...s} />
    <path d="M90 274v46M350 274v46" {...s} strokeWidth={10} />
    <g transform="rotate(-10 92 214)">
      <circle cx="72" cy="184" r="12" fill={Y} {...s} /><circle cx="116" cy="184" r="12" fill={Y} {...s} />
      <circle cx="94" cy="214" r="34" fill={W} {...s} />
      <path d="M94 196v18l13 8M70 242l-8 8M118 242l8 8" fill="none" {...s} />
    </g>
    <path d="M42 196l-16-6M46 174l-12-14M146 176l12-14" {...s} />
    <g fill="none" {...s} strokeWidth={6}><path d="M272 132h22l-22 24h22" /><path d="M308 90h28l-28 32h28" /><path d="M350 130h16l-16 18h16" /></g>
    <g transform="rotate(8 345 225)"><rect x="318" y="226" width="56" height="12" rx="3" fill={Y} {...s} /><rect x="322" y="214" width="48" height="12" rx="3" fill={L} {...s} /></g>
  </svg>
)

export const Backpack = ({ className = '' }) => (
  <svg viewBox="0 0 120 130" className={className} aria-hidden="true">
    <path d="M40 30c0-28 40-28 40 0" fill="none" {...s} strokeWidth={7} />
    <rect x="18" y="26" width="84" height="96" rx="30" fill={B} {...s} />
    <rect x="34" y="72" width="52" height="38" rx="12" fill={Y} {...s} />
    <path d="M34 86h52M60 86v8" {...s} />
    <circle cx="45" cy="50" r="5" fill={I} /><circle cx="75" cy="50" r="5" fill={I} /><path d="M50 58q10 9 20 0" fill="none" {...s} />
  </svg>
)

export const EmptyRoom = ({ className = '' }) => (
  <svg viewBox="0 0 240 130" className={className} aria-hidden="true">
    <rect x="30" y="8" width="180" height="66" rx="6" fill={I} {...s} />
    <path d="M58 30q10-10 20 0t20 0M60 48h60" fill="none" stroke={L} strokeWidth="4" strokeLinecap="round" />
    <text x="164" y="54" fill={W} fontSize="30" fontFamily="'Bagel Fat One', sans-serif" textAnchor="middle">?</text>
    {[22, 96, 170].map((x, i) => (
      <g key={x}><rect x={x} y="92" width="48" height="10" rx="4" fill={[P, Y, B][i]} {...s} /><path d={`M${x + 8} 102v22M${x + 40} 102v22`} {...s} /></g>
    ))}
  </svg>
)

export const Star = ({ className = '', fill = Y }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true"><path d="M20 2l4 13 14 5-14 5-4 13-4-13-14-5 14-5z" fill={fill} stroke={I} strokeWidth="2.5" strokeLinejoin="round" /></svg>
)
