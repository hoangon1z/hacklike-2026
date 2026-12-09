import { Fragment, useId } from 'react';

function useSvgId(prefix: string): string {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}-${raw}`;
}

export type NoelBaubleVariant = 'red' | 'gold' | 'blue';

interface Point2D {
  x: number;
  y: number;
}

interface PineClusterData {
  x: number;
  y: number;
  tangentDeg: number;
  scale: number;
  hasBerry: boolean;
  hasFrost: boolean;
}

type LedBulbColor = 'red' | 'gold' | 'emerald' | 'ice-blue' | 'warm-white';

interface LedBulbPlacement {
  x: number;
  y: number;
  tiltDeg: number;
  color: LedBulbColor;
  delay: string;
}

const SWAG_LEFT: readonly [Point2D, Point2D, Point2D] = [
  { x: 10, y: 22 },
  { x: 95, y: 58 },
  { x: 180, y: 22 },
];

const SWAG_RIGHT: readonly [Point2D, Point2D, Point2D] = [
  { x: 180, y: 22 },
  { x: 265, y: 58 },
  { x: 350, y: 22 },
];

function evalQuadPoint(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  t: number,
): Point2D {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function evalQuadAngleDeg(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  t: number,
): number {
  const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function sampleStrand(u: number): { x: number; y: number; tangentDeg: number } {
  if (u < 0.5) {
    const t = u * 2;
    const pt = evalQuadPoint(SWAG_LEFT[0], SWAG_LEFT[1], SWAG_LEFT[2], t);
    const tangentDeg = evalQuadAngleDeg(SWAG_LEFT[0], SWAG_LEFT[1], SWAG_LEFT[2], t);
    return { x: pt.x, y: pt.y, tangentDeg };
  }
  const t = (u - 0.5) * 2;
  const pt = evalQuadPoint(SWAG_RIGHT[0], SWAG_RIGHT[1], SWAG_RIGHT[2], t);
  const tangentDeg = evalQuadAngleDeg(SWAG_RIGHT[0], SWAG_RIGHT[1], SWAG_RIGHT[2], t);
  return { x: pt.x, y: pt.y, tangentDeg };
}

const PINE_CLUSTERS: readonly PineClusterData[] = Array.from({ length: 42 }, (_, i) => {
  const u = (i + 0.35) / 42;
  const pos = sampleStrand(u);
  return {
    x: Number(pos.x.toFixed(1)),
    y: Number(pos.y.toFixed(1)),
    tangentDeg: Number(pos.tangentDeg.toFixed(1)),
    scale: i % 3 === 0 ? 1.08 : i % 2 === 0 ? 0.96 : 0.88,
    hasBerry: i % 7 === 2,
    hasFrost: i % 4 === 1,
  };
});

const LED_PALETTE_ORDER: readonly LedBulbColor[] = [
  'red',
  'gold',
  'emerald',
  'ice-blue',
  'warm-white',
];

const LED_COLOR_TOKENS: Record<
  LedBulbColor,
  { core: string; mid: string; tip: string; halo: string }
> = {
  red: { core: '#ffe4e6', mid: '#ef4444', tip: '#991b1b', halo: '#ef4444' },
  gold: { core: '#fefce8', mid: '#facc15', tip: '#ca8a04', halo: '#facc15' },
  emerald: { core: '#dcfce7', mid: '#22c55e', tip: '#15803d', halo: '#22c55e' },
  'ice-blue': { core: '#f0f9ff', mid: '#38bdf8', tip: '#0369a1', halo: '#38bdf8' },
  'warm-white': { core: '#ffffff', mid: '#fef3c7', tip: '#d97706', halo: '#fde68a' },
};

const LED_BULBS: readonly LedBulbPlacement[] = Array.from({ length: 15 }, (_, i) => {
  const u = (i + 0.5) / 15;
  const pos = sampleStrand(u);
  const sway = ((i % 3) - 1) * 4;
  return {
    x: Number(pos.x.toFixed(1)),
    y: Number((pos.y + 4.5).toFixed(1)),
    tiltDeg: Number((pos.tangentDeg * 0.24 + sway).toFixed(1)),
    color: LED_PALETTE_ORDER[i % LED_PALETTE_ORDER.length],
    delay: `${(((i * 0.31) % 1.8) + (i % 2) * 0.14).toFixed(2)}s`,
  };
});

const BAUBLE_THEMES: Record<
  NoelBaubleVariant,
  {
    highlight: string;
    mid: string;
    deep: string;
    edge: string;
    rim: string;
    aura: string;
    artwork: string;
    artworkShadow: string;
  }
> = {
  red: {
    highlight: '#fecaca',
    mid: '#ef4444',
    deep: '#991b1b',
    edge: '#450a0a',
    rim: '#fda4af',
    aura: '#ef4444',
    artwork: '#fef9c3',
    artworkShadow: '#7f1d1d',
  },
  gold: {
    highlight: '#fefce8',
    mid: '#eab308',
    deep: '#a16207',
    edge: '#713f12',
    rim: '#fef08a',
    aura: '#facc15',
    artwork: '#ffffff',
    artworkShadow: '#854d0e',
  },
  blue: {
    highlight: '#e0f2fe',
    mid: '#0284c7',
    deep: '#1e3a8a',
    edge: '#0f172a',
    rim: '#7dd3fc',
    aura: '#38bdf8',
    artwork: '#ffffff',
    artworkShadow: '#0c4a6e',
  },
};

export function NoelLamp3D({
  size = 72,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('noel-lamp');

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
        <radialGradient id={`${id}-ambient`} cx="50%" cy="54%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.46" />
          <stop offset="52%" stopColor="#f59e0b" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-gold-h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="22%" stopColor="#ca8a04" />
          <stop offset="48%" stopColor="#fef08a" />
          <stop offset="72%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id={`${id}-gold-bright`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
        <linearGradient id={`${id}-gold-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eab308" />
          <stop offset="60%" stopColor="#a16207" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>
        <radialGradient id={`${id}-gold-ball`} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>
        <radialGradient id={`${id}-glass-glow`} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.64" />
          <stop offset="85%" stopColor="#b45309" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#451a03" stopOpacity="0.68" />
        </radialGradient>
        <linearGradient id={`${id}-candle`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="35%" stopColor="#fffbeb" />
          <stop offset="78%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <radialGradient id={`${id}-flame-halo`} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-flame-outer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
        <linearGradient id={`${id}-flame-core`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="62%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <linearGradient id={`${id}-holly`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="45%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <radialGradient id={`${id}-berry`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="40%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>

      {/* Warm Ambient Light & Ground Shadow */}
      <circle cx="60" cy="68" r="46" fill={`url(#${id}-ambient)`} />
      <ellipse cx="60" cy="113" rx="30" ry="4.5" fill={`url(#${id}-shadow)`} />

      {/* Hanging Ring & Chimney Finial */}
      <circle
        cx="60"
        cy="10.5"
        r="5"
        stroke={`url(#${id}-gold-h)`}
        strokeWidth="2.6"
        fill="none"
      />
      <path
        d="M57 7.8 A4.2 4.2 0 0 1 62 7.4"
        stroke="#fef9c3"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <circle cx="60" cy="17.5" r="3.4" fill={`url(#${id}-gold-ball)`} />
      <path
        d="M51 24 C51 20 69 20 69 24 L72 28 L48 28 Z"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.6"
      />
      <rect x="46" y="27.5" width="28" height="3.5" rx="1.6" fill={`url(#${id}-gold-h)`} />

      {/* 3D Pagoda Lantern Roof */}
      <path d="M60 29 L28 43 L60 44 Z" fill={`url(#${id}-gold-bright)`} />
      <path d="M60 29 L92 43 L60 44 Z" fill={`url(#${id}-gold-dark)`} />
      <line
        x1="60"
        y1="29"
        x2="60"
        y2="44"
        stroke="#fef9c3"
        strokeWidth="1.2"
        opacity="0.7"
      />
      <rect
        x="25"
        y="42.5"
        width="70"
        height="4.5"
        rx="2.2"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.6"
      />

      {/* Snow-Dusted Roof Cap */}
      <path
        d="M50 23.5 Q60 20.4 70 23.5 Q65 25.2 60 24.4 Q55 25.2 50 23.5 Z"
        fill={`url(#${id}-snow)`}
      />
      <path
        d="M60 29.2 C52.5 31 40.5 35.8 27.6 41.4 C25.2 42.4 26.2 45 29.2 44.5 C34 43.8 39 45.2 44 43.5 C49 42 54 44 59 42.2 C65 40.6 70 43.2 76 41.8 C81 40.8 86 43.5 90.6 42.8 C93.2 42.4 93.4 40.5 91 39.4 C79.2 34.4 67.2 30.8 60 29.2 Z"
        fill={`url(#${id}-snow)`}
      />
      <path
        d="M32 40.2 Q46 34.2 59.5 30.6"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Glowing Amber Glass Chamber */}
      <rect x="35" y="47" width="50" height="49" rx="2" fill={`url(#${id}-glass-glow)`} />

      {/* Back Frame Depth Lines */}
      <path
        d="M42 48 L42 95 M78 48 L78 95"
        stroke="#78350f"
        strokeWidth="1.2"
        opacity="0.28"
      />

      {/* Warm Candle & Flame Core */}
      <ellipse cx="60" cy="93.5" rx="11" ry="2.6" fill="#92400e" />
      <rect x="53.5" y="71" width="13" height="22.5" rx="2.5" fill={`url(#${id}-candle)`} />
      <path
        d="M53.5 72.5 Q56 76 58 72.5 Q60 77.5 62.5 72.5 Q64.5 75.5 66.5 72.5 L66.5 71 Q60 69.5 53.5 71 Z"
        fill="#fffbeb"
      />
      <line
        x1="60"
        y1="67"
        x2="60"
        y2="71"
        stroke="#451a03"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="60" cy="60" r="15" fill={`url(#${id}-flame-halo)`} />
      <path
        d="M60 49 C64.8 55 66.2 61.5 63.8 65.5 C62 68 58 68 56.2 65.5 C53.8 61.5 55.2 55 60 49 Z"
        fill={`url(#${id}-flame-outer)`}
      />
      <path
        d="M60 54.5 C62.5 58 63.2 62 61.8 64.5 C60.8 66 59.2 66 58.2 64.5 C56.8 62 57.5 58 60 54.5 Z"
        fill={`url(#${id}-flame-core)`}
      />
      <ellipse cx="60" cy="62.2" rx="1.4" ry="2.2" fill="#ffffff" />

      {/* Glass Pane Diagonal Specular Sheen */}
      <polygon points="37,50 47,50 37,79" fill="#ffffff" opacity="0.22" />
      <polygon points="50,50 54,50 37,93 37,86" fill="#ffffff" opacity="0.12" />
      <polygon points="73,50 82,50 82,66" fill="#ffffff" opacity="0.14" />

      {/* Golden Metal Lantern Frame & Victorian Mullions */}
      <rect x="30" y="46.5" width="60" height="3" rx="1" fill={`url(#${id}-gold-h)`} />
      <path
        d="M45 49 L45 95.5 M75 49 L75 95.5"
        stroke={`url(#${id}-gold-bright)`}
        strokeWidth="1.6"
        opacity="0.88"
      />
      <path
        d="M37 54 Q41 48 45 51 M45 53 Q60 46.5 75 53 M75 51 Q79 48 83 54"
        stroke={`url(#${id}-gold-bright)`}
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />
      <rect
        x="31.5"
        y="46.5"
        width="5.5"
        height="50"
        rx="1.5"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.5"
      />
      <rect
        x="83"
        y="46.5"
        width="5.5"
        height="50"
        rx="1.5"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.5"
      />

      {/* Stepped Golden Base Pedestal */}
      <rect
        x="29"
        y="95.5"
        width="62"
        height="4.5"
        rx="2"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.5"
      />
      <path
        d="M32 100 L88 100 L92 107 C92.5 108.5 91 109.5 89 109.5 L31 109.5 C29 109.5 27.5 108.5 28 107 Z"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.6"
      />
      <line
        x1="34"
        y1="102"
        x2="72"
        y2="102"
        stroke="#fef9c3"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Snow Dust on Left Base Ledge */}
      <path
        d="M29.2 95.5 C32.6 93.4 38.8 93.8 41.8 95.8 C38 97 32 97 29.2 95.5 Z"
        fill={`url(#${id}-snow)`}
      />

      {/* Holly Leaves & Glossy Berries Accent */}
      <g transform="translate(86 98)">
        <g transform="rotate(-24)">
          <path
            d="M0 0 C4 -4.5 9.5 -3.5 14 -6.5 C12.5 -2 14.5 1 17 2.5 C13 4 11.5 7 12.5 10 C8 7.5 3.5 7 0 0 Z"
            fill={`url(#${id}-holly)`}
            stroke="#052e16"
            strokeWidth="0.5"
          />
          <path
            d="M1 0 L13.5 1.5"
            stroke="#86efac"
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
        <g transform="rotate(68)">
          <path
            d="M0 0 C3.5 -4 8.5 -3 12.5 -5.5 C11.5 -1.5 13 1 15 2.5 C11.5 3.5 10 6 11 8.5 C7 6.5 3 6 0 0 Z"
            fill={`url(#${id}-holly)`}
            stroke="#052e16"
            strokeWidth="0.5"
          />
          <path
            d="M1 0 L12 1.2"
            stroke="#86efac"
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.5"
          />
        </g>
        <circle cx="-1.5" cy="-1.5" r="3.4" fill={`url(#${id}-berry)`} />
        <circle cx="-2.6" cy="-2.6" r="1" fill="#ffffff" opacity="0.88" />
        <circle cx="3.2" cy="0.4" r="3.1" fill={`url(#${id}-berry)`} />
        <circle cx="2.2" cy="-0.6" r="0.9" fill="#ffffff" opacity="0.85" />
        <circle cx="0.4" cy="3.8" r="3.2" fill={`url(#${id}-berry)`} />
        <circle cx="-0.6" cy="2.8" r="0.9" fill="#ffffff" opacity="0.85" />
      </g>

      {/* Warm Sparkle Accents */}
      <path
        d="M21 55 L22.2 58 L25.2 59.2 L22.2 60.4 L21 63.4 L19.8 60.4 L16.8 59.2 L19.8 58 Z"
        fill="#fef08a"
        opacity="0.85"
      />
      <path
        d="M99 50 L100 52.5 L102.5 53.5 L100 54.5 L99 57 L98 54.5 L95.5 53.5 L98 52.5 Z"
        fill="#fef9c3"
        opacity="0.8"
      />
    </svg>
  );
}

export function NoelLedGarland3D({
  width = 320,
  className = '',
}: {
  width?: number;
  className?: string;
}) {
  const id = useSvgId('noel-led-garland');
  const height = Math.round((width * 100) / 360);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 360 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-pine-stem`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="55%" stopColor="#14532d" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <radialGradient id={`${id}-berry`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <linearGradient id={`${id}-socket`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="42%" stopColor="#334155" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        {LED_PALETTE_ORDER.map((color) => {
          const token = LED_COLOR_TOKENS[color];
          return (
            <Fragment key={color}>
              <radialGradient id={`${id}-halo-${color}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={token.core} stopOpacity="0.88" />
                <stop offset="38%" stopColor={token.halo} stopOpacity="0.46" />
                <stop offset="100%" stopColor={token.halo} stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${id}-bulb-${color}`} cx="38%" cy="32%" r="72%">
                <stop offset="0%" stopColor={token.core} />
                <stop offset="42%" stopColor={token.mid} />
                <stop offset="100%" stopColor={token.tip} />
              </radialGradient>
            </Fragment>
          );
        })}
      </defs>

      {/* Drop Shadow Beneath Pine Garland */}
      <path
        d="M10 24 Q95 60 180 24 Q265 60 350 24"
        stroke="#020617"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.16"
        transform="translate(0 3)"
      />

      {/* Core Evergreen Bough Spine */}
      <path
        d="M10 22 Q95 58 180 22 Q265 58 350 22"
        stroke={`url(#${id}-pine-stem)`}
        strokeWidth="7.5"
        strokeLinecap="round"
      />

      {/* Layered Pine-Needle Garland Texture */}
      {PINE_CLUSTERS.map((cluster, idx) => (
        <g
          key={idx}
          transform={`translate(${cluster.x} ${cluster.y}) rotate(${cluster.tangentDeg}) scale(${cluster.scale})`}
        >
          {/* Deep shadow pine needles */}
          <path
            d="M-3 0 L-8 -9.5 M0 0 L-2 -11 M3 0 L6 -9.5 M-4 0 L-9 9.5 M0 0 L1 11 M4 0 L8 9"
            stroke="#052e16"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Mid emerald evergreen needles */}
          <path
            d="M-4.5 -0.5 L-10 -7.5 M-1 -1 L-4 -10 M2 -0.5 L5 -10.5 M5 0 L10 -6.5 M-4 0.5 L-9.5 7.5 M-0.5 1 L-2 10.5 M3 1 L7.5 9.5"
            stroke="#15803d"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          {/* Sunlit pine needle tips */}
          <path
            d="M-2 -1.5 L-5.5 -8.5 M1.5 -1.5 L3.5 -9 M-1 1.5 L-4 8.5 M2.5 1.5 L6 8"
            stroke="#22c55e"
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.88"
          />
          {cluster.hasFrost && (
            <path
              d="M-3 -3 L-6 -8.5 M2 2.5 L5 8"
              stroke="#e0f2fe"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity="0.72"
            />
          )}
          {cluster.hasBerry && (
            <g transform="translate(1 -1.5)">
              <circle cx="-1.6" cy="0" r="2" fill={`url(#${id}-berry)`} />
              <circle cx="1.6" cy="1.2" r="1.9" fill={`url(#${id}-berry)`} />
              <circle cx="-2.1" cy="-0.6" r="0.6" fill="#ffffff" opacity="0.85" />
            </g>
          )}
        </g>
      ))}

      {/* Coiled Dark Wire Threading Through Pine */}
      <path
        d="M10 21 C45 50 135 50 180 21 C225 50 315 50 350 21"
        stroke="#0f172a"
        strokeWidth="1.5"
        strokeDasharray="6 4"
        strokeLinecap="round"
        opacity="0.78"
      />

      {/* Twinkling Multicolored 3D LED Bulbs */}
      {LED_BULBS.map((bulb, idx) => (
        <g
          key={idx}
          transform={`translate(${bulb.x} ${bulb.y}) rotate(${bulb.tiltDeg})`}
        >
          {/* Static Socket Cap & Brass Collar */}
          <rect
            x="-2.4"
            y="-1"
            width="4.8"
            height="4.6"
            rx="1.1"
            fill={`url(#${id}-socket)`}
          />
          <rect
            x="-2.9"
            y="2.9"
            width="5.8"
            height="2.1"
            rx="0.8"
            fill="#ca8a04"
          />

          {/* Animated Glowing LED Bulb + Halo (no SVG transform attribute here) */}
          <g className="hl-led-bulb" style={{ animationDelay: bulb.delay }}>
            <circle
              cx="0"
              cy="12"
              r="14"
              fill={`url(#${id}-halo-${bulb.color})`}
            />
            <path
              d="M-3.4 4.8 C-4.4 9.2 -3.6 15.8 0 17.8 C3.6 15.8 4.4 9.2 3.4 4.8 Z"
              fill={`url(#${id}-bulb-${bulb.color})`}
            />
            <ellipse
              cx="0"
              cy="11"
              rx="1.5"
              ry="3.1"
              fill="#ffffff"
              opacity="0.58"
            />
            <ellipse
              cx="-1.4"
              cy="8.6"
              rx="0.85"
              ry="2"
              fill="#ffffff"
              opacity="0.9"
            />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function NoelBell3D({
  size = 68,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('noel-bell');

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
        <radialGradient id={`${id}-aura`} cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#eab308" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-gold-bell`} x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="18%" stopColor="#ca8a04" />
          <stop offset="40%" stopColor="#fef08a" />
          <stop offset="56%" stopColor="#fef9c3" />
          <stop offset="78%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>
        <radialGradient id={`${id}-bell-interior`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#451a03" />
          <stop offset="70%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>
        <radialGradient id={`${id}-clapper`} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#451a03" />
        </radialGradient>
        <linearGradient id={`${id}-bell-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#fef9c3" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-holly`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="45%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <linearGradient id={`${id}-holly-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="50%" stopColor="#166534" />
          <stop offset="100%" stopColor="#052e16" />
        </linearGradient>
        <linearGradient id={`${id}-satin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="35%" stopColor="#dc2626" />
          <stop offset="78%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#450a0a" />
        </linearGradient>
        <linearGradient id={`${id}-satin-fold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7f1d1d" />
          <stop offset="100%" stopColor="#450a0a" />
        </linearGradient>
        <radialGradient id={`${id}-knot`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="40%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <radialGradient id={`${id}-berry`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="42%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
      </defs>

      {/* Warm Golden Halo & Ground Shadow */}
      <circle cx="60" cy="64" r="48" fill={`url(#${id}-aura)`} />
      <ellipse cx="60" cy="107" rx="38" ry="5" fill={`url(#${id}-shadow)`} />

      {/* Back Pine Needles & Holly Leaves */}
      <g transform="translate(60 32)">
        <path
          d="M-16 -2 L-30 -11 M-12 2 L-28 0 M16 -2 L30 -11 M12 2 L28 0"
          stroke="#14532d"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Left Upper & Lower Holly Leaves */}
        <g transform="rotate(-158)">
          <path
            d="M0 0 C6 -6 14 -5 21 -9.5 C19 -3 22 1.5 26 3.5 C20 6 18 10 19 14.5 C12 10.5 5.5 9.5 0 0 Z"
            fill={`url(#${id}-holly)`}
            stroke="#052e16"
            strokeWidth="0.6"
          />
          <path
            d="M2 0.5 L20 2"
            stroke="#86efac"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
        <g transform="rotate(-122)">
          <path
            d="M0 0 C5 -5 12 -4 18 -8 C16 -2 19 1.5 22 3 C17 5 15 8.5 16 12 C10 8.5 5 8 0 0 Z"
            fill={`url(#${id}-holly-dark)`}
            stroke="#052e16"
            strokeWidth="0.6"
          />
        </g>
        {/* Right Upper & Lower Holly Leaves */}
        <g transform="rotate(-22)">
          <path
            d="M0 0 C6 -6 14 -5 21 -9.5 C19 -3 22 1.5 26 3.5 C20 6 18 10 19 14.5 C12 10.5 5.5 9.5 0 0 Z"
            fill={`url(#${id}-holly)`}
            stroke="#052e16"
            strokeWidth="0.6"
          />
          <path
            d="M2 0.5 L20 2"
            stroke="#86efac"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
        <g transform="rotate(-58)">
          <path
            d="M0 0 C5 -5 12 -4 18 -8 C16 -2 19 1.5 22 3 C17 5 15 8.5 16 12 C10 8.5 5 8 0 0 Z"
            fill={`url(#${id}-holly-dark)`}
            stroke="#052e16"
            strokeWidth="0.6"
          />
        </g>
      </g>

      {/* Twin Golden 3D Bells (Left slightly behind, Right slightly forward) */}
      {[
        { tx: 56, ty: 36, rot: 22 },
        { tx: 64, ty: 36, rot: -22 },
      ].map((bell) => (
        <g
          key={bell.rot}
          transform={`translate(${bell.tx} ${bell.ty}) rotate(${bell.rot})`}
        >
          <ellipse cx="0" cy="51.5" rx="22.5" ry="6.2" fill={`url(#${id}-bell-interior)`} />
          <line
            x1="0"
            y1="44"
            x2="0"
            y2="56"
            stroke="#451a03"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="0" cy="56.5" r="5.4" fill={`url(#${id}-clapper)`} />
          <circle cx="-1.6" cy="54.8" r="1.5" fill="#fef9c3" opacity="0.88" />
          <path
            d="M-6 2 C-14 4 -16 17 -17 31 C-18 41 -22 47 -24.5 51.5 C-17 56.2 17 56.2 24.5 51.5 C22 47 18 41 17 31 C16 17 14 4 6 2 Z"
            fill={`url(#${id}-gold-bell)`}
            stroke="#78350f"
            strokeWidth="0.65"
          />
          <path
            d="M-19.2 44.5 Q0 49.5 19.2 44.5"
            stroke="#92400e"
            strokeWidth="1.2"
            opacity="0.55"
          />
          <path
            d="M-21.2 47.2 Q0 52.4 21.2 47.2"
            stroke="#fef9c3"
            strokeWidth="1.1"
            opacity="0.7"
          />
          <path
            d="M-23 51.4 Q0 56 23 51.4"
            stroke="#fef9c3"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.78"
          />
          <path
            d="M-7.5 6 C-11.5 14 -12 31 -14.5 46 L-5.5 47.5 C-5 33 -4.5 15 -2.5 6 Z"
            fill={`url(#${id}-bell-shine)`}
          />
          <ellipse
            cx="-8.5"
            cy="17"
            rx="2.3"
            ry="6"
            transform="rotate(8 -8.5 17)"
            fill="#ffffff"
            opacity="0.85"
          />
        </g>
      ))}

      {/* Rich Crimson Satin Bow & Flowing Tails */}
      <g>
        {/* Ribbon Tails */}
        <path
          d="M55 34 C49 46 43 56 38 66 L47 63 L52 69 C55 57 57 46 59 35 Z"
          fill={`url(#${id}-satin)`}
          stroke="#450a0a"
          strokeWidth="0.6"
        />
        <path
          d="M65 34 C71 46 77 56 82 66 L73 63 L68 69 C65 57 63 46 61 35 Z"
          fill={`url(#${id}-satin)`}
          stroke="#450a0a"
          strokeWidth="0.6"
        />
        <path
          d="M52 40 C48 49 45 56 42 63 M68 40 C72 49 75 56 78 63"
          stroke="#fca5a5"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* Left Bow Loop */}
        <path
          d="M55 29 C46 14 27 12 26 26 C25.5 37 42 40 55 34 Z"
          fill={`url(#${id}-satin)`}
          stroke="#450a0a"
          strokeWidth="0.6"
        />
        <path
          d="M51 30 C44 23 34 22 33 28 C33 33 43 34 51 32 Z"
          fill={`url(#${id}-satin-fold)`}
          opacity="0.72"
        />
        <path
          d="M31 20 C37 16 45 18 51 24"
          stroke="#fecaca"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.68"
        />

        {/* Right Bow Loop */}
        <path
          d="M65 29 C74 14 93 12 94 26 C94.5 37 78 40 65 34 Z"
          fill={`url(#${id}-satin)`}
          stroke="#450a0a"
          strokeWidth="0.6"
        />
        <path
          d="M69 30 C76 23 86 22 87 28 C87 33 77 34 69 32 Z"
          fill={`url(#${id}-satin-fold)`}
          opacity="0.72"
        />
        <path
          d="M89 20 C83 16 75 18 69 24"
          stroke="#fecaca"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.62"
        />

        {/* Center Satin Knot */}
        <rect
          x="52.5"
          y="24.5"
          width="15"
          height="12.5"
          rx="5"
          fill={`url(#${id}-knot)`}
          stroke="#450a0a"
          strokeWidth="0.6"
        />
        <ellipse cx="57.5" cy="28.5" rx="3" ry="1.8" fill="#ffffff" opacity="0.45" />

        {/* Glossy Holly Berry Trio Above Knot */}
        <circle cx="55.5" cy="21" r="3.4" fill={`url(#${id}-berry)`} />
        <circle cx="54.4" cy="19.8" r="1" fill="#ffffff" opacity="0.88" />
        <circle cx="64.5" cy="21" r="3.4" fill={`url(#${id}-berry)`} />
        <circle cx="63.4" cy="19.8" r="1" fill="#ffffff" opacity="0.88" />
        <circle cx="60" cy="16.8" r="3.6" fill={`url(#${id}-berry)`} />
        <circle cx="58.8" cy="15.6" r="1.1" fill="#ffffff" opacity="0.9" />
      </g>

      {/* Crisp Specular Sparkles */}
      <path
        d="M16 44 L17.2 47 L20.2 48.2 L17.2 49.4 L16 52.4 L14.8 49.4 L11.8 48.2 L14.8 47 Z"
        fill="#fef08a"
        opacity="0.88"
      />
      <path
        d="M104 47 L105 49.5 L107.5 50.5 L105 51.5 L104 54 L103 51.5 L100.5 50.5 L103 49.5 Z"
        fill="#fef9c3"
        opacity="0.85"
      />
    </svg>
  );
}

const SNOWFLAKE_ARMS = [0, 60, 120, 180, 240, 300] as const;

export function NoelBauble3D({
  size = 56,
  variant = 'red',
  className = '',
}: {
  size?: number;
  variant?: NoelBaubleVariant;
  className?: string;
}) {
  const id = useSvgId('noel-bauble');
  const theme = BAUBLE_THEMES[variant];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 116"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-aura`} cx="50%" cy="54%" r="50%">
          <stop offset="0%" stopColor={theme.aura} stopOpacity="0.28" />
          <stop offset="65%" stopColor={theme.aura} stopOpacity="0.08" />
          <stop offset="100%" stopColor={theme.aura} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-sphere`} cx="33%" cy="29%" r="72%">
          <stop offset="0%" stopColor={theme.highlight} />
          <stop offset="28%" stopColor={theme.mid} />
          <stop offset="66%" stopColor={theme.deep} />
          <stop offset="100%" stopColor={theme.edge} />
        </radialGradient>
        <linearGradient id={`${id}-gold-h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="22%" stopColor="#ca8a04" />
          <stop offset="48%" stopColor="#fef08a" />
          <stop offset="72%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>
        <linearGradient id={`${id}-window-glare`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="50" cy="73" r="35" />
        </clipPath>
      </defs>

      {/* Soft Ambient Aura */}
      <circle cx="50" cy="73" r="44" fill={`url(#${id}-aura)`} />

      {/* Hanging Cord & Golden Eyelet Ring */}
      <line
        x1="50"
        y1="2"
        x2="50"
        y2="20"
        stroke={`url(#${id}-gold-h)`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1="49.3"
        y1="3"
        x2="49.3"
        y2="19"
        stroke="#fef9c3"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.7"
      />
      <circle
        cx="50"
        cy="23.8"
        r="4.3"
        stroke={`url(#${id}-gold-h)`}
        strokeWidth="2.3"
        fill="none"
      />

      {/* Base 3D Sphere */}
      <circle cx="50" cy="73" r="35" fill={`url(#${id}-sphere)`} />

      {/* Surface Artwork & Spherical Reflections Clipped to Ball */}
      <g clipPath={`url(#${id}-clip)`}>
        {/* Crown Cap Cast Shadow on Sphere Pole */}
        <ellipse cx="50" cy="39.5" rx="13" ry="3.2" fill="#0f172a" opacity="0.34" />

        {/* Subtle Festive Dotted Band */}
        <path
          d="M15 84 Q50 100 85 78"
          stroke={theme.artwork}
          strokeWidth="1.4"
          strokeDasharray="1.5 4.2"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* Delicate Snowflake Medallion Artwork */}
        <g transform="translate(53.5 74.5)">
          {[
            { dx: 0.7, dy: 0.9, stroke: theme.artworkShadow, width: 1.35, opacity: 0.38, showTips: false },
            { dx: 0, dy: 0, stroke: theme.artwork, width: 1.25, opacity: 0.9, showTips: true },
          ].map((layer, idx) => (
            <g
              key={idx}
              transform={layer.dx || layer.dy ? `translate(${layer.dx} ${layer.dy})` : undefined}
              opacity={layer.opacity}
            >
              {SNOWFLAKE_ARMS.map((angle) => (
                <g key={angle} transform={`rotate(${angle})`}>
                  <path
                    d="M0 0 L0 -14 M0 -6.5 L-3.2 -9.5 M0 -6.5 L3.2 -9.5 M0 -10.5 L-2.2 -12.5 M0 -10.5 L2.2 -12.5"
                    stroke={layer.stroke}
                    strokeWidth={layer.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {layer.showTips && <circle cx="0" cy="-14.5" r="1.1" fill={layer.stroke} />}
                </g>
              ))}
              {layer.showTips && <circle cx="0" cy="0" r="2.2" fill={layer.stroke} />}
            </g>
          ))}
        </g>

        {/* Flanking 4-Point Stars & Snow Specks */}
        <path
          d="M72 53 L73.2 56 L76.2 57.2 L73.2 58.4 L72 61.4 L70.8 58.4 L67.8 57.2 L70.8 56 Z"
          fill={theme.artwork}
          opacity="0.88"
        />
        <path
          d="M31 86 L32 88.4 L34.4 89.4 L32 90.4 L31 92.8 L30 90.4 L27.6 89.4 L30 88.4 Z"
          fill={theme.artwork}
          opacity="0.8"
        />
        <circle cx="67" cy="91" r="1.2" fill={theme.artwork} opacity="0.72" />
        <circle cx="28" cy="70" r="1.1" fill={theme.artwork} opacity="0.65" />

        {/* Spherical Glossy Window Reflection & Rim Bounce Light */}
        <path
          d="M23 67 C22 49 34 40 48 40 C37 46 30 56 29 69 Z"
          fill={`url(#${id}-window-glare)`}
        />
        <ellipse
          cx="33.5"
          cy="52.5"
          rx="6.2"
          ry="3.6"
          transform="rotate(-34 33.5 52.5)"
          fill="#ffffff"
          opacity="0.82"
        />
        <circle cx="28.2" cy="59.4" r="1.7" fill="#ffffff" opacity="0.86" />
        <path
          d="M55 104.5 A32.5 32.5 0 0 0 81.5 78"
          stroke={theme.rim}
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.34"
        />
      </g>

      {/* Outer Glass Edge Rim */}
      <circle
        cx="50"
        cy="73"
        r="34.7"
        stroke="#ffffff"
        strokeOpacity="0.18"
        strokeWidth="0.8"
      />

      {/* Golden Fluted Crown Cap */}
      <rect
        x="43.8"
        y="26.4"
        width="12.4"
        height="3.2"
        rx="1.5"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.4"
      />
      <path
        d="M40 29 C40 27.6 60 27.6 60 29 L62.5 37.5 C57 40 43 40 37.5 37.5 Z"
        fill={`url(#${id}-gold-h)`}
        stroke="#78350f"
        strokeWidth="0.6"
      />
      {/* Fluted Ridge Ribs */}
      <path
        d="M42 29.4 L40.5 37.2 M46 29 L45.5 38 M50 28.8 L50 38.2 M54 29 L54.5 38 M58 29.4 L59.5 37.2"
        stroke="#78350f"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.52"
      />
      <path
        d="M43.8 29.2 L42.8 37.3 M47.8 28.9 L47.6 38 M51.8 28.9 L52.1 38"
        stroke="#fef9c3"
        strokeWidth="0.85"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Scalloped Crown Collar */}
      <path
        d="M37.5 37.5 Q40.8 39.8 43.8 37.7 Q46.9 39.8 50 37.7 Q53.1 39.8 56.2 37.7 Q59.2 39.8 62.5 37.5"
        stroke="#fef08a"
        strokeWidth="1.15"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
