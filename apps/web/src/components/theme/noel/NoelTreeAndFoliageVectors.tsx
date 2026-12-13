import { useId } from 'react';

function useSvgId(prefix: string) {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}-${raw}`;
}

type OrnamentTone = 'red' | 'gold' | 'blue' | 'magenta';

interface TreeOrnament {
  cx: number;
  cy: number;
  r: number;
  tone: OrnamentTone;
}

interface TreeBulb {
  cx: number;
  cy: number;
  color: string;
  halo: string;
  phaseClass: string;
}

const TREE_ORNAMENTS: TreeOrnament[] = [
  { cx: 80, cy: 41, r: 4.5, tone: 'gold' },
  { cx: 101, cy: 47, r: 4.3, tone: 'red' },
  { cx: 64, cy: 70, r: 5.1, tone: 'blue' },
  { cx: 92, cy: 65, r: 5.3, tone: 'red' },
  { cx: 116, cy: 75, r: 4.8, tone: 'gold' },
  { cx: 52, cy: 100, r: 5.5, tone: 'red' },
  { cx: 82, cy: 95, r: 5.4, tone: 'magenta' },
  { cx: 118, cy: 102, r: 5.7, tone: 'blue' },
  { cx: 46, cy: 128, r: 5.8, tone: 'gold' },
  { cx: 88, cy: 125, r: 6.1, tone: 'red' },
  { cx: 130, cy: 126, r: 5.5, tone: 'magenta' },
];

const TREE_BULBS: TreeBulb[] = [
  { cx: 91, cy: 35, color: '#7dd3fc', halo: '#38bdf8', phaseClass: 'hl-tree-bulb' },
  { cx: 71, cy: 52, color: '#fef08a', halo: '#facc15', phaseClass: 'hl-tree-bulb b-2' },
  { cx: 108, cy: 56, color: '#fef9c3', halo: '#fde047', phaseClass: 'hl-tree-bulb b-3' },
  { cx: 104, cy: 62, color: '#86efac', halo: '#22c55e', phaseClass: 'hl-tree-bulb' },
  { cx: 53, cy: 81, color: '#fef9c3', halo: '#fde047', phaseClass: 'hl-tree-bulb b-2' },
  { cx: 77, cy: 78, color: '#f9a8d4', halo: '#ec4899', phaseClass: 'hl-tree-bulb b-3' },
  { cx: 126, cy: 84, color: '#fca5a5', halo: '#ef4444', phaseClass: 'hl-tree-bulb' },
  { cx: 99, cy: 89, color: '#fde047', halo: '#eab308', phaseClass: 'hl-tree-bulb b-2' },
  { cx: 40, cy: 108, color: '#7dd3fc', halo: '#38bdf8', phaseClass: 'hl-tree-bulb b-3' },
  { cx: 67, cy: 109, color: '#fef9c3', halo: '#fde047', phaseClass: 'hl-tree-bulb' },
  { cx: 134, cy: 111, color: '#86efac', halo: '#22c55e', phaseClass: 'hl-tree-bulb b-2' },
  { cx: 35, cy: 130, color: '#fca5a5', halo: '#ef4444', phaseClass: 'hl-tree-bulb b-3' },
  { cx: 66, cy: 135, color: '#7dd3fc', halo: '#38bdf8', phaseClass: 'hl-tree-bulb' },
  { cx: 109, cy: 136, color: '#fef9c3', halo: '#fde047', phaseClass: 'hl-tree-bulb b-2' },
  { cx: 144, cy: 129, color: '#fde047', halo: '#eab308', phaseClass: 'hl-tree-bulb b-3' },
];

export function NoelTreeDetailed3D({
  size = 140,
  detailedBranches = false,
  className = '',
}: {
  size?: number;
  detailedBranches?: boolean;
  className?: string;
}) {
  const id = useSvgId('noel-tree');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-ground-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.26" />
          <stop offset="65%" stopColor="#0f172a" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-snowbank`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#bfdbfe" />
        </linearGradient>
        <linearGradient id={`${id}-trunk`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3b1b0a" />
          <stop offset="38%" stopColor="#8b4f24" />
          <stop offset="62%" stopColor="#6b3a17" />
          <stop offset="100%" stopColor="#2e1306" />
        </linearGradient>
        <radialGradient id={`${id}-pine-deep`} cx="40%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="42%" stopColor="#047857" />
          <stop offset="78%" stopColor="#064e3b" />
          <stop offset="100%" stopColor="#022c22" />
        </radialGradient>
        <radialGradient id={`${id}-pine-mid`} cx="38%" cy="24%" r="74%">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="44%" stopColor="#059669" />
          <stop offset="82%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#022c22" />
        </radialGradient>
        <radialGradient id={`${id}-pine-top`} cx="38%" cy="24%" r="74%">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="40%" stopColor="#10b981" />
          <stop offset="82%" stopColor="#047857" />
          <stop offset="100%" stopColor="#064e3b" />
        </radialGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#f0f9ff" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <linearGradient id={`${id}-gold-garland`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="28%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#fef9c3" />
          <stop offset="80%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <radialGradient id={`${id}-star-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.92" />
          <stop offset="38%" stopColor="#fde047" stopOpacity="0.52" />
          <stop offset="72%" stopColor="#f59e0b" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-star-fill`} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="32%" stopColor="#fef08a" />
          <stop offset="70%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
        <radialGradient id={`${id}-ball-red`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="32%" stopColor="#ef4444" />
          <stop offset="74%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#450a0a" />
        </radialGradient>
        <radialGradient id={`${id}-ball-gold`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="34%" stopColor="#facc15" />
          <stop offset="76%" stopColor="#ca8a04" />
          <stop offset="100%" stopColor="#713f12" />
        </radialGradient>
        <radialGradient id={`${id}-ball-blue`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="34%" stopColor="#38bdf8" />
          <stop offset="74%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0c4a6e" />
        </radialGradient>
        <radialGradient id={`${id}-ball-magenta`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fce7f3" />
          <stop offset="34%" stopColor="#f472b6" />
          <stop offset="74%" stopColor="#be185d" />
          <stop offset="100%" stopColor="#500724" />
        </radialGradient>
        <linearGradient id={`${id}-gift-red`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="48%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <linearGradient id={`${id}-gift-blue`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="48%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id={`${id}-gift-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="50%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
        <linearGradient id={`${id}-ribbon-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        {detailedBranches && (
          <g id={`${id}-sprig`} strokeLinecap="round" strokeLinejoin="round">
            <path d="M0 0 Q9 7 24 10 L17 11 21 14 11 11 14 15 4 9Z" fill="#064332" />
            <path d="M1 1 Q9 6 23 10 M6 4l5 7 M12 7l5 5 M15 8l7 0" stroke="#218360" strokeWidth="2.3" />
            <path d="M2 0l7 8 M5 2l9 2 M9 5l5 5 M11 5l8 1 M15 7l6 4" stroke="#65b68a" strokeWidth="1.2" />
            <path d="M8 3l6 1 M15 6l5 1 M18 9l5 1" stroke="#c4e4cf" strokeWidth=".85" />
          </g>
        )}
      </defs>

      {/* Base shadow and snowy ground mound */}
      <ellipse cx="90" cy="166" rx="64" ry="9.5" fill={`url(#${id}-ground-shadow)`} />
      <path
        d="M34 162 C52 154 128 154 146 162 C136 168 114 170 90 170 C66 170 44 168 34 162 Z"
        fill={`url(#${id}-snowbank)`}
      />

      {/* Trunk with bark shadow under bottom bough */}
      <rect x="80" y="138" width="20" height="25" rx="4" fill={`url(#${id}-trunk)`} />
      <rect x="80" y="138" width="20" height="7" fill="#1e0b03" opacity="0.45" />
      <path d="M86 146 L86 159 M93 145 L93 157" stroke="#a16207" strokeWidth="1" opacity="0.32" strokeLinecap="round" />

      {/* Back bough depth silhouettes */}
      <path
        d="M90 95 C118 109 147 126 164 141 C146 151 34 151 16 141 C33 126 62 109 90 95 Z"
        fill="#022c22"
      />

      {/* Tier 4: Bottom Evergreen Boughs */}
      <path
        d="M90 92 C116 105 144 123 162 138 C156 144 146 146 138 142 C130 148 118 149 109 144 C100 150 80 150 71 144 C62 149 50 148 42 142 C34 146 24 144 18 138 C36 123 64 105 90 92 Z"
        fill={`url(#${id}-pine-deep)`}
      />
      {/* Tier 4 inner foliage ridge & shadow under Tier 3 */}
      <path
        d="M90 92 C108 104 126 116 140 128 C122 135 58 135 40 128 C54 116 72 104 90 92 Z"
        fill="#022c22"
        opacity="0.32"
      />
      {/* Tier 4 fluffy snow drift */}
      <path
        d="M19 138 C28 143 37 137 43 140 C51 146 62 141 71 143 C81 148 99 148 109 143 C118 141 129 146 137 140 C143 137 152 143 161 138 C158 144 147 148 138 144 C129 150 118 150 109 146 C99 152 81 152 71 146 C62 150 51 150 42 144 C33 148 22 144 19 138 Z"
        fill={`url(#${id}-snow)`}
      />
      <ellipse cx="42" cy="123" rx="7" ry="2.6" transform="rotate(-14 42 123)" fill={`url(#${id}-snow)`} opacity="0.82" />
      <ellipse cx="137" cy="122" rx="7" ry="2.6" transform="rotate(14 137 122)" fill={`url(#${id}-snow)`} opacity="0.82" />

      {/* Tier 3: Lower-Mid Boughs */}
      <path
        d="M90 68 C113 80 137 97 152 112 C146 118 138 119 131 115 C124 121 113 122 106 117 C97 123 83 123 74 117 C67 122 56 121 49 115 C42 119 34 118 28 112 C43 97 67 80 90 68 Z"
        fill={`url(#${id}-pine-mid)`}
      />
      <path
        d="M90 68 C106 79 121 91 132 102 C116 108 64 108 48 102 C59 91 74 79 90 68 Z"
        fill="#022c22"
        opacity="0.28"
      />
      {/* Tier 3 fluffy snow drift */}
      <path
        d="M29 112 C37 117 44 111 50 114 C57 119 66 115 74 116 C83 121 97 121 106 116 C114 115 123 119 130 114 C136 111 143 117 151 112 C148 118 139 121 131 117 C123 123 113 123 106 119 C97 125 83 125 74 119 C67 123 57 123 49 117 C41 121 32 118 29 112 Z"
        fill={`url(#${id}-snow)`}
      />
      <ellipse cx="55" cy="94" rx="6" ry="2.2" transform="rotate(-16 55 94)" fill={`url(#${id}-snow)`} opacity="0.84" />
      <ellipse cx="126" cy="95" rx="6" ry="2.2" transform="rotate(16 126 95)" fill={`url(#${id}-snow)`} opacity="0.84" />

      {/* Tier 2: Upper-Mid Boughs */}
      <path
        d="M90 45 C109 57 126 72 138 86 C133 91 126 92 119 88 C113 94 106 94 102 90 C94 95 86 95 78 90 C74 94 67 94 61 88 C54 92 47 91 42 86 C54 72 71 57 90 45 Z"
        fill={`url(#${id}-pine-mid)`}
      />
      <path
        d="M90 45 C102 54 114 64 122 73 C109 78 71 78 58 73 C66 64 78 54 90 45 Z"
        fill="#022c22"
        opacity="0.25"
      />
      {/* Tier 2 fluffy snow drift */}
      <path
        d="M43 86 C49 90 55 85 61 87 C67 92 73 88 78 89 C86 94 94 94 102 89 C107 88 113 92 119 87 C125 85 131 90 137 86 C135 91 127 94 119 90 C113 95 106 95 102 92 C94 97 86 97 78 92 C74 95 67 95 61 90 C53 94 45 91 43 86 Z"
        fill={`url(#${id}-snow)`}
      />

      {/* Tier 1: Top Crown Boughs */}
      <path
        d="M90 23 C103 34 114 47 122 59 C117 64 111 64 107 61 C100 66 80 66 73 61 C69 64 63 64 58 59 C66 47 77 34 90 23 Z"
        fill={`url(#${id}-pine-top)`}
      />
      {/* Tier 1 fluffy snow drift */}
      <path
        d="M59 59 C64 63 69 59 73 60 C80 65 100 65 107 60 C111 59 116 63 121 59 C118 64 112 66 107 63 C99 68 81 68 73 63 C68 66 62 64 59 59 Z"
        fill={`url(#${id}-snow)`}
      />
      <ellipse cx="77" cy="43" rx="4.6" ry="1.8" transform="rotate(-24 77 43)" fill={`url(#${id}-snow)`} opacity="0.85" />
      <ellipse cx="102" cy="44" rx="4.4" ry="1.8" transform="rotate(24 102 44)" fill={`url(#${id}-snow)`} opacity="0.85" />

      {detailedBranches && [34, 55, 80, 106].map((y, tier) => (
        <g key={y} transform={`translate(90 ${y})`}>
          {[-1, 1].map(side => (
            <g key={side} transform={`scale(${side} 1)`}>
              <g className="pine-bough" style={{ animationDelay: `${tier * .18 + side * .08 - 2}s` }}>
                {Array.from({ length: tier + 3 }, (_, i) => (
                  <use key={i} href={`#${id}-sprig`}
                    transform={`translate(${i * (6 + tier)} ${i * 3.3}) rotate(${42 - i * 9}) scale(${.78 + tier * .1})`} />
                ))}
              </g>
            </g>
          ))}
        </g>
      ))}

      {/* Spiral Golden Garland */}
      <g>
        <path
          d="M69 44 Q90 54 114 50 M54 66 Q88 81 128 73 M39 94 Q88 113 142 103 M26 125 Q88 144 153 130"
          stroke="#78350f"
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.32"
          transform="translate(0 1.4)"
        />
        <path
          d="M69 44 Q90 54 114 50 M54 66 Q88 81 128 73 M39 94 Q88 113 142 103 M26 125 Q88 144 153 130"
          stroke={`url(#${id}-gold-garland)`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M69 44 Q90 54 114 50 M54 66 Q88 81 128 73 M39 94 Q88 113 142 103 M26 125 Q88 144 153 130"
          stroke="#fef9c3"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeDasharray="0.4 6.8"
        />
      </g>

      {/* Delicate Fairy Light Wire */}
      <path
        d="M84 36 Q95 39 104 37 M66 53 Q88 61 112 55 M49 82 Q88 94 130 82 M36 109 Q88 122 138 110 M29 128 Q88 145 148 128"
        stroke="#064e3b"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Animated Blinking LED Lights */}
      {TREE_BULBS.map((bulb, idx) => (
        <g key={idx} className={bulb.phaseClass}
          style={detailedBranches ? { animationDelay: `${idx * .16 - 3}s` } : undefined}>
          <circle cx={bulb.cx} cy={bulb.cy} r="4.8" fill={bulb.halo} opacity="0.34" />
          <circle cx={bulb.cx} cy={bulb.cy} r="2.4" fill={bulb.color} />
          <circle cx={bulb.cx - 0.5} cy={bulb.cy - 0.5} r="1" fill="#ffffff" />
        </g>
      ))}

      {/* Colorful Glossy 3D Ornaments */}
      {TREE_ORNAMENTS.map((item, idx) => (
        <g key={idx} className="pine-ornament" style={{
          transformOrigin: `${item.cx}px ${item.cy - item.r - 2}px`,
          animationDelay: `${item.cy * .007 - 1.85}s`,
        }}>
          <circle cx={item.cx + 0.8} cy={item.cy + 1.2} r={item.r} fill="#022c22" opacity="0.35" />
          <circle
            cx={item.cx}
            cy={item.cy - item.r - 1.2}
            r="1.3"
            stroke="#fde047"
            strokeWidth="0.9"
            fill="none"
          />
          <rect
            x={item.cx - 1.7}
            y={item.cy - item.r - 0.7}
            width="3.4"
            height="1.9"
            rx="0.6"
            fill="#facc15"
          />
          <circle cx={item.cx} cy={item.cy} r={item.r} fill={`url(#${id}-ball-${item.tone})`} />
          <ellipse
            cx={item.cx - item.r * 0.34}
            cy={item.cy - item.r * 0.34}
            rx={item.r * 0.32}
            ry={item.r * 0.18}
            transform={`rotate(-35 ${item.cx - item.r * 0.34} ${item.cy - item.r * 0.34})`}
            fill="#ffffff"
            opacity="0.88"
          />
          <path
            d={`M ${item.cx - item.r * 0.45} ${item.cy + item.r * 0.52} Q ${item.cx} ${item.cy + item.r * 0.82} ${item.cx + item.r * 0.48} ${item.cy + item.r * 0.48}`}
            stroke="#ffffff"
            strokeWidth="0.85"
            strokeLinecap="round"
            opacity="0.28"
          />
        </g>
      ))}

      {/* Glowing 3D Star Topper with Halo */}
      <g>
        <circle className="pine-halo" cx="90" cy="17" r="21" fill={`url(#${id}-star-halo)`} />
        <path
          d="M90 1 L90 33 M74 17 L106 17 M79 6 L101 28 M101 6 L79 28"
          stroke="#fef9c3"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.58"
        />
        <rect x="88.5" y="21" width="3" height="5" rx="1" fill="#ca8a04" />
        <path
          d="M90 4.5 L93.1 12.8 L101.9 13.1 L95 18.6 L97.4 27.1 L90 22.2 L82.6 27.1 L85 18.6 L78.1 13.1 L86.9 12.8 Z"
          fill={`url(#${id}-star-fill)`}
          stroke="#fef9c3"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        {/* 3D star facet shading */}
        <polygon points="90,4.5 93.1,12.8 90,17" fill="#ffffff" opacity="0.45" />
        <polygon points="101.9,13.1 95,18.6 90,17" fill="#b45309" opacity="0.32" />
        <polygon points="97.4,27.1 90,22.2 90,17" fill="#92400e" opacity="0.35" />
        <polygon points="78.1,13.1 86.9,12.8 90,17" fill="#fef9c3" opacity="0.42" />
        <circle cx="89" cy="15.5" r="1.8" fill="#ffffff" opacity="0.9" />
      </g>

      {/* Wrapped 3D Gift Boxes at Base */}
      {/* Left Crimson Gift Box */}
      <g transform="translate(24 139)">
        <ellipse cx="15" cy="24" rx="16" ry="3.2" fill="#0f172a" opacity="0.18" />
        <rect x="1.5" y="5" width="27" height="19" rx="3" fill={`url(#${id}-gift-red)`} />
        <rect x="0" y="3" width="30" height="5.5" rx="2" fill="#ef4444" />
        <rect x="1.5" y="8.5" width="27" height="1.8" fill="#450a0a" opacity="0.28" />
        <rect x="12.5" y="3" width="5" height="21" fill={`url(#${id}-ribbon-gold)`} />
        <rect x="1.5" y="12.5" width="27" height="4" fill={`url(#${id}-ribbon-gold)`} />
        <path d="M15 3.5 C9.5 -2.5 5 1 13 4.5 Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="0.6" />
        <path d="M15 3.5 C20.5 -2.5 25 1 17 4.5 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="0.6" />
        <circle cx="15" cy="3.5" r="2.2" fill="#fef9c3" />
      </g>

      {/* Right Back Royal Blue Gift Box */}
      <g transform="translate(126 137)">
        <ellipse cx="15" cy="25.5" rx="16" ry="3.2" fill="#0f172a" opacity="0.18" />
        <rect x="1.5" y="5" width="27" height="20.5" rx="3" fill={`url(#${id}-gift-blue)`} />
        <rect x="0" y="3" width="30" height="5.5" rx="2" fill="#3b82f6" />
        <rect x="1.5" y="8.5" width="27" height="1.8" fill="#172554" opacity="0.3" />
        <rect x="12.5" y="3" width="5" height="22.5" fill="#f8fafc" />
        <rect x="1.5" y="13" width="27" height="4" fill="#e2e8f0" />
        <path d="M15 3.5 C9.5 -2.5 5 1 13 4.5 Z" fill={`url(#${id}-ribbon-gold)`} />
        <path d="M15 3.5 C20.5 -2.5 25 1 17 4.5 Z" fill="#eab308" />
        <circle cx="15" cy="3.5" r="2.2" fill="#fef08a" />
      </g>

      {/* Front Right Emerald Gift Box */}
      <g transform="translate(107 148)">
        <ellipse cx="10.5" cy="18.5" rx="11.5" ry="2.5" fill="#0f172a" opacity="0.2" />
        <rect x="1" y="4" width="19" height="14.5" rx="2.5" fill={`url(#${id}-gift-green)`} />
        <rect x="0" y="2.5" width="21" height="4.2" rx="1.6" fill="#10b981" />
        <rect x="8.5" y="2.5" width="4" height="16" fill={`url(#${id}-gift-red)`} />
        <rect x="1" y="10" width="19" height="3.2" fill={`url(#${id}-gift-red)`} />
        <path d="M10.5 2.8 C6.5 -1.8 3.5 0.8 9 3.6 Z" fill="#f87171" />
        <path d="M10.5 2.8 C14.5 -1.8 17.5 0.8 12 3.6 Z" fill="#dc2626" />
        <circle cx="10.5" cy="2.8" r="1.7" fill="#fecaca" />
      </g>
    </svg>
  );
}

interface NeedleStroke {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tone: 'dark' | 'mid' | 'bright' | 'snow';
  width: number;
}

const FOLIAGE_NEEDLES: NeedleStroke[] = [
  // Upper sweeping pine branch (from 12,18 to 104,32)
  { x1: 24, y1: 18, x2: 33, y2: 6, tone: 'dark', width: 2.2 },
  { x1: 28, y1: 18, x2: 41, y2: 8, tone: 'mid', width: 2 },
  { x1: 35, y1: 18, x2: 49, y2: 7, tone: 'dark', width: 2.2 },
  { x1: 42, y1: 18, x2: 57, y2: 9, tone: 'bright', width: 1.8 },
  { x1: 50, y1: 19, x2: 66, y2: 10, tone: 'mid', width: 2.1 },
  { x1: 58, y1: 20, x2: 75, y2: 12, tone: 'dark', width: 2.1 },
  { x1: 67, y1: 22, x2: 84, y2: 15, tone: 'bright', width: 1.8 },
  { x1: 76, y1: 24, x2: 93, y2: 19, tone: 'mid', width: 2 },
  { x1: 85, y1: 27, x2: 103, y2: 24, tone: 'dark', width: 2 },
  { x1: 93, y1: 29, x2: 111, y2: 31, tone: 'bright', width: 1.8 },
  { x1: 96, y1: 30, x2: 109, y2: 38, tone: 'mid', width: 1.9 },
  { x1: 84, y1: 27, x2: 96, y2: 39, tone: 'dark', width: 2 },
  { x1: 72, y1: 24, x2: 83, y2: 37, tone: 'mid', width: 1.9 },
  { x1: 60, y1: 21, x2: 70, y2: 34, tone: 'dark', width: 2 },
  // Snow frosting on upper pine branch needles
  { x1: 38, y1: 14, x2: 51, y2: 8, tone: 'snow', width: 1.7 },
  { x1: 54, y1: 16, x2: 68, y2: 11, tone: 'snow', width: 1.8 },
  { x1: 71, y1: 20, x2: 86, y2: 16, tone: 'snow', width: 1.8 },
  { x1: 89, y1: 25, x2: 103, y2: 24, tone: 'snow', width: 1.6 },

  // Diagonal center sprig (from 16,18 to 82,76)
  { x1: 36, y1: 34, x2: 55, y2: 33, tone: 'dark', width: 2.1 },
  { x1: 45, y1: 42, x2: 66, y2: 43, tone: 'mid', width: 2 },
  { x1: 54, y1: 51, x2: 76, y2: 54, tone: 'dark', width: 2.1 },
  { x1: 63, y1: 60, x2: 85, y2: 65, tone: 'bright', width: 1.8 },
  { x1: 72, y1: 68, x2: 91, y2: 77, tone: 'mid', width: 1.9 },
  { x1: 74, y1: 70, x2: 83, y2: 87, tone: 'dark', width: 2 },
  { x1: 63, y1: 60, x2: 69, y2: 80, tone: 'mid', width: 1.9 },
  { x1: 53, y1: 50, x2: 56, y2: 71, tone: 'dark', width: 2 },
  { x1: 43, y1: 41, x2: 44, y2: 62, tone: 'bright', width: 1.8 },
  { x1: 58, y1: 53, x2: 75, y2: 55, tone: 'snow', width: 1.6 },
  { x1: 67, y1: 62, x2: 83, y2: 66, tone: 'snow', width: 1.6 },

  // Vertical left pine branch (from 16,16 to 33,104)
  { x1: 18, y1: 30, x2: 7, y2: 42, tone: 'dark', width: 2.2 },
  { x1: 19, y1: 40, x2: 8, y2: 53, tone: 'mid', width: 2 },
  { x1: 21, y1: 50, x2: 9, y2: 65, tone: 'dark', width: 2.1 },
  { x1: 23, y1: 61, x2: 11, y2: 76, tone: 'bright', width: 1.8 },
  { x1: 25, y1: 72, x2: 14, y2: 88, tone: 'mid', width: 2 },
  { x1: 28, y1: 83, x2: 19, y2: 100, tone: 'dark', width: 2 },
  { x1: 30, y1: 93, x2: 29, y2: 110, tone: 'bright', width: 1.8 },
  { x1: 31, y1: 94, x2: 41, y2: 107, tone: 'mid', width: 1.9 },
  { x1: 27, y1: 80, x2: 40, y2: 92, tone: 'dark', width: 2 },
  { x1: 24, y1: 68, x2: 37, y2: 78, tone: 'mid', width: 1.9 },
  { x1: 21, y1: 55, x2: 35, y2: 64, tone: 'dark', width: 2 },
  // Snow frosting on left branch needles
  { x1: 16, y1: 44, x2: 9, y2: 54, tone: 'snow', width: 1.6 },
  { x1: 20, y1: 62, x2: 12, y2: 75, tone: 'snow', width: 1.7 },
  { x1: 26, y1: 84, x2: 20, y2: 98, tone: 'snow', width: 1.6 },
];

const NEEDLE_COLORS: Record<NeedleStroke['tone'], string> = {
  dark: '#064e3b',
  mid: '#15803d',
  bright: '#34d399',
  snow: '#f0f9ff',
};

export function NoelPineFoliage3D({
  size = 90,
  flip = false,
  className = '',
}: {
  size?: number;
  flip?: boolean;
  className?: string;
}) {
  const id = useSvgId('noel-foliage');

  const hollyLeaves = [
    { x: 24, y: 20, angle: 12, scale: 1.02, snow: true },
    { x: 22, y: 24, angle: 44, scale: 0.96, snow: false },
    { x: 18, y: 25, angle: 76, scale: 0.92, snow: true },
  ];

  const berries = [
    { cx: 29, cy: 19, r: 5.8 },
    { cx: 19, cy: 27, r: 5.5 },
    { cx: 26, cy: 29, r: 6.4 },
    { cx: 68, cy: 25, r: 4.3 },
    { cx: 75, cy: 29, r: 3.9 },
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-twig`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
        <linearGradient id={`${id}-holly-lit`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="48%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <linearGradient id={`${id}-holly-shade`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <radialGradient id={`${id}-berry`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="30%" stopColor="#ef4444" />
          <stop offset="72%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#450a0a" />
        </radialGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>

      <g transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
        {/* Soft ambient shadow behind corner cluster */}
        <ellipse cx="42" cy="40" rx="34" ry="30" fill="#0f172a" opacity="0.1" />

        {/* Woody pine stems */}
        <path
          d="M11 17 Q54 15 101 31 M14 15 Q50 44 80 75 M15 16 Q19 56 32 99"
          stroke={`url(#${id}-twig)`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        {/* Dense evergreen & snowy pine needles */}
        {FOLIAGE_NEEDLES.map((needle, idx) => (
          <line
            key={idx}
            x1={needle.x1}
            y1={needle.y1}
            x2={needle.x2}
            y2={needle.y2}
            stroke={NEEDLE_COLORS[needle.tone]}
            strokeWidth={needle.width}
            strokeLinecap="round"
            opacity={needle.tone === 'snow' ? 0.92 : 0.96}
          />
        ))}

        {/* Layered 3D Holly Leaves */}
        {hollyLeaves.map((leaf, idx) => (
          <g
            key={idx}
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.scale})`}
          >
            {/* Contact shadow */}
            <path
              d="M0 0 Q7 -4 12 -13 Q17 -7 25 -13 Q30 -5 35 -10 Q38 -3 43 0 Q38 3 35 10 Q30 5 25 13 Q17 7 12 13 Q7 4 0 0 Z"
              fill="#022c22"
              opacity="0.34"
              transform="translate(1.5 2.2)"
            />
            {/* Sunlit leaf body */}
            <path
              d="M0 0 Q7 -4 12 -13 Q17 -7 25 -13 Q30 -5 35 -10 Q38 -3 43 0 Q38 3 35 10 Q30 5 25 13 Q17 7 12 13 Q7 4 0 0 Z"
              fill={`url(#${id}-holly-lit)`}
            />
            {/* Shaded lower half for crisp 3D midrib fold */}
            <path
              d="M0 0 L43 0 Q38 3 35 10 Q30 5 25 13 Q17 7 12 13 Q7 4 0 0 Z"
              fill={`url(#${id}-holly-shade)`}
              opacity="0.62"
            />
            {/* Central vein & lateral veins */}
            <path
              d="M2 0 L39 0 M14 0 L12 -9 M25 0 L24 -9 M16 0 L14 9 M27 0 L26 8"
              stroke="#bbf7d0"
              strokeWidth="1.05"
              strokeLinecap="round"
              opacity="0.72"
            />
            {/* Rim specular edge */}
            <path
              d="M2 -0.5 Q7.5 -4.5 12 -12 Q17 -7 25 -12"
              stroke="#dcfce7"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity="0.58"
            />
            {leaf.snow && (
              <path
                d="M12 -11.5 C15.5 -9 19 -8.2 24.5 -11.4 C27 -7.4 31 -6.4 34.2 -8.8 C30.5 -5.4 26 -4.6 21 -6 C16 -5.2 13 -7.8 12 -11.5 Z"
                fill={`url(#${id}-snow)`}
                opacity="0.94"
              />
            )}
          </g>
        ))}

        {/* Glossy 3D Crimson Holly Berries */}
        {berries.map((berry, idx) => (
          <g key={idx}>
            <circle cx={berry.cx + 1} cy={berry.cy + 1.4} r={berry.r} fill="#052e16" opacity="0.32" />
            <circle cx={berry.cx} cy={berry.cy} r={berry.r} fill={`url(#${id}-berry)`} />
            <circle cx={berry.cx + berry.r * 0.25} cy={berry.cy + berry.r * 0.25} r={berry.r * 0.14} fill="#450a0a" opacity="0.75" />
            <ellipse
              cx={berry.cx - berry.r * 0.32}
              cy={berry.cy - berry.r * 0.34}
              rx={berry.r * 0.34}
              ry={berry.r * 0.2}
              transform={`rotate(-35 ${berry.cx - berry.r * 0.32} ${berry.cy - berry.r * 0.34})`}
              fill="#ffffff"
              opacity="0.88"
            />
          </g>
        ))}

        {/* Subtle Golden Sparkles */}
        <path
          d="M90 12 L91.8 16.2 L96 18 L91.8 19.8 L90 24 L88.2 19.8 L84 18 L88.2 16.2 Z"
          fill="#fde047"
        />
        <path
          d="M59 53 L60.3 56.2 L63.5 57.5 L60.3 58.8 L59 62 L57.7 58.8 L54.5 57.5 L57.7 56.2 Z"
          fill="#fef08a"
        />
        <path
          d="M17 75 L18.2 77.8 L21 79 L18.2 80.2 L17 83 L15.8 80.2 L13 79 L15.8 77.8 Z"
          fill="#facc15"
          opacity="0.9"
        />
        <circle cx="99" cy="43" r="1.8" fill="#fef08a" opacity="0.9" />
        <circle cx="48" cy="86" r="1.5" fill="#fde047" opacity="0.8" />
        <circle cx="77" cy="45" r="1.4" fill="#fef9c3" opacity="0.85" />
      </g>
    </svg>
  );
}

interface PineconeScale {
  x: number;
  y: number;
  w: number;
  h: number;
  shade: 'lit' | 'mid' | 'dark';
  snow: number;
}

// Ordered top-to-bottom and outer-to-inner for natural 3D overlapping scale depth
const PINECONE_SCALES: PineconeScale[] = [
  // Row 1 (stem crown)
  { x: 41, y: 31, w: 11, h: 11, shade: 'dark', snow: 0.9 },
  { x: 59, y: 31, w: 11, h: 11, shade: 'mid', snow: 0.95 },
  { x: 50, y: 30, w: 12, h: 11.5, shade: 'lit', snow: 1 },
  // Row 2
  { x: 35.5, y: 40, w: 12, h: 13, shade: 'dark', snow: 0.85 },
  { x: 64.5, y: 40, w: 12, h: 13, shade: 'mid', snow: 0.95 },
  { x: 45, y: 39.5, w: 13, h: 13, shade: 'lit', snow: 1 },
  { x: 55, y: 39.5, w: 13, h: 13, shade: 'lit', snow: 1 },
  // Row 3 (widest belly)
  { x: 31.5, y: 50, w: 12.5, h: 14, shade: 'dark', snow: 0.8 },
  { x: 68.5, y: 50, w: 12.5, h: 14, shade: 'mid', snow: 0.9 },
  { x: 41, y: 49.5, w: 13.5, h: 14, shade: 'mid', snow: 0.95 },
  { x: 59, y: 49.5, w: 13.5, h: 14, shade: 'lit', snow: 0.95 },
  { x: 50, y: 49, w: 14, h: 14.5, shade: 'lit', snow: 1 },
  // Row 4
  { x: 35.5, y: 60.5, w: 12.5, h: 13.5, shade: 'dark', snow: 0.6 },
  { x: 64.5, y: 60.5, w: 12.5, h: 13.5, shade: 'mid', snow: 0.75 },
  { x: 45, y: 60, w: 13.5, h: 14, shade: 'mid', snow: 0.85 },
  { x: 55, y: 60, w: 13.5, h: 14, shade: 'lit', snow: 0.85 },
  // Row 5
  { x: 41, y: 70, w: 12, h: 13, shade: 'dark', snow: 0.35 },
  { x: 59, y: 70, w: 12, h: 13, shade: 'mid', snow: 0.55 },
  { x: 50, y: 69.5, w: 13, h: 13.5, shade: 'lit', snow: 0.7 },
  // Row 6 (tapering tip)
  { x: 45.5, y: 78.5, w: 11, h: 12, shade: 'dark', snow: 0 },
  { x: 54.5, y: 78.5, w: 11, h: 12, shade: 'mid', snow: 0.35 },
  { x: 50, y: 83, w: 10, h: 11, shade: 'lit', snow: 0 },
];

const SPRIG_NEEDLES: NeedleStroke[] = [
  { x1: 50, y1: 21, x2: 33, y2: 11, tone: 'dark', width: 2 },
  { x1: 47, y1: 21, x2: 26, y2: 17, tone: 'mid', width: 1.9 },
  { x1: 44, y1: 22, x2: 24, y2: 26, tone: 'dark', width: 2 },
  { x1: 53, y1: 20, x2: 43, y2: 8, tone: 'mid', width: 1.9 },
  { x1: 56, y1: 19, x2: 56, y2: 6, tone: 'bright', width: 1.8 },
  { x1: 60, y1: 19, x2: 68, y2: 8, tone: 'dark', width: 2 },
  { x1: 64, y1: 18, x2: 78, y2: 11, tone: 'mid', width: 1.9 },
  { x1: 67, y1: 18, x2: 84, y2: 18, tone: 'bright', width: 1.8 },
  { x1: 69, y1: 19, x2: 83, y2: 27, tone: 'dark', width: 2 },
  { x1: 64, y1: 20, x2: 75, y2: 32, tone: 'mid', width: 1.9 },
  // Frosted snow dust on sprig needles
  { x1: 56, y1: 16, x2: 57, y2: 7, tone: 'snow', width: 1.5 },
  { x1: 64, y1: 17, x2: 76, y2: 11, tone: 'snow', width: 1.5 },
  { x1: 46, y1: 19, x2: 34, y2: 12, tone: 'snow', width: 1.4 },
];

export function NoelPinecone3D({
  size = 64,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('noel-pinecone');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-twig`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5c2d0e" />
          <stop offset="50%" stopColor="#8b4f24" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
        <linearGradient id={`${id}-scale-lit`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="28%" stopColor="#b45309" />
          <stop offset="72%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#3b1806" />
        </linearGradient>
        <linearGradient id={`${id}-scale-mid`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="32%" stopColor="#92400e" />
          <stop offset="76%" stopColor="#5c270a" />
          <stop offset="100%" stopColor="#2c1003" />
        </linearGradient>
        <linearGradient id={`${id}-scale-dark`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="40%" stopColor="#6b2e0c" />
          <stop offset="100%" stopColor="#270e02" />
        </linearGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>

      <ellipse cx="52" cy="90" rx="22" ry="5" fill={`url(#${id}-shadow)`} />

      {/* Small evergreen pine needle sprig at top */}
      <g>
        {SPRIG_NEEDLES.map((needle, idx) => (
          <line
            key={idx}
            x1={needle.x1}
            y1={needle.y1}
            x2={needle.x2}
            y2={needle.y2}
            stroke={NEEDLE_COLORS[needle.tone]}
            strokeWidth={needle.width}
            strokeLinecap="round"
            opacity={needle.tone === 'snow' ? 0.9 : 0.96}
          />
        ))}
        <path
          d="M40 22 Q56 17 72 19"
          stroke={`url(#${id}-twig)`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>

      {/* Layered 3D Pinecone tilted naturally from twig */}
      <g transform="rotate(-8 50 54)">
        {/* Stem connector */}
        <path d="M50 18 L50 28" stroke={`url(#${id}-twig)`} strokeWidth="4.2" strokeLinecap="round" />

        {/* Deep inner core shadow for authentic dark crevices between scales */}
        <ellipse cx="50" cy="54" rx="18" ry="27" fill="#1c0a02" />

        {/* Sculpted overlapping scales with snow dust crests */}
        {PINECONE_SCALES.map((scale, idx) => {
          const hw = scale.w / 2;
          const topY = scale.y - scale.h * 0.42;
          const midY = scale.y + scale.h * 0.22;
          const botY = scale.y + scale.h * 0.62;
          const d = `M ${scale.x - hw} ${midY} Q ${scale.x} ${topY} ${scale.x + hw} ${midY} Q ${scale.x} ${botY} ${scale.x - hw} ${midY} Z`;
          const crestStartY = 0.7312 * midY + 0.2688 * topY;
          const crestCtrlY = 0.2688 * midY + 0.7312 * topY;
          const apexY = (midY + topY) / 2;

          return (
            <g key={idx}>
              {/* Scale shadow below rim */}
              <path d={d} fill="#170801" opacity="0.55" transform="translate(0 1.4)" />
              {/* Scale body */}
              <path
                d={d}
                fill={`url(#${id}-scale-${scale.shade})`}
                stroke="#f59e0b"
                strokeOpacity="0.22"
                strokeWidth="0.65"
              />
              {/* Subtle warm rim bevel highlight */}
              <path
                d={`M ${scale.x - hw * 0.68} ${crestStartY + 0.45} Q ${scale.x} ${crestCtrlY + 0.55} ${scale.x + hw * 0.68} ${crestStartY + 0.45}`}
                stroke="#fcd34d"
                strokeWidth="0.7"
                strokeLinecap="round"
                opacity="0.34"
              />
              {/* Powdery snow dust along upper scale crest */}
              {scale.snow > 0 && (
                <path
                  d={`M ${scale.x - hw * 0.68} ${crestStartY + 0.2} Q ${scale.x} ${crestCtrlY + 0.35} ${scale.x + hw * 0.68} ${crestStartY + 0.2} Q ${scale.x} ${apexY + scale.h * 0.22} ${scale.x - hw * 0.68} ${crestStartY + 0.2} Z`}
                  fill={`url(#${id}-snow)`}
                  opacity={scale.snow}
                />
              )}
            </g>
          );
        })}
      </g>

      {/* Subtle frost glint */}
      <path
        d="M72 36 L73.1 38.6 L75.7 39.7 L73.1 40.8 L72 43.4 L70.9 40.8 L68.3 39.7 L70.9 38.6 Z"
        fill="#e0f2fe"
        opacity="0.85"
      />
    </svg>
  );
}
