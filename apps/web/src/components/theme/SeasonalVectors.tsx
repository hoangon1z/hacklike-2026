import { useId } from 'react';
import { SiteThemePreset } from '../../theme/siteTheme';

function useSvgId(prefix: string) {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}-${raw}`;
}

export function ChristmasTree3D({
  size = 86,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('xmas-tree');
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
        <radialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-trunk`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5c3317" />
          <stop offset="45%" stopColor="#8b4f24" />
          <stop offset="100%" stopColor="#4a260f" />
        </linearGradient>
        <radialGradient id={`${id}-pine1`} cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="45%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#064e3b" />
        </radialGradient>
        <radialGradient id={`${id}-pine2`} cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="50%" stopColor="#166534" />
          <stop offset="100%" stopColor="#052e16" />
        </radialGradient>
        <radialGradient id={`${id}-star`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </radialGradient>
        <radialGradient id={`${id}-red-ball`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#fca5a5" />
          <stop offset="40%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <radialGradient id={`${id}-gold-ball`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#854d0e" />
        </radialGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbeafe" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="109" rx="34" ry="7" fill={`url(#${id}-shadow)`} />

      {/* Trunk */}
      <rect x="52" y="88" width="16" height="19" rx="4" fill={`url(#${id}-trunk)`} />

      {/* Bottom tier */}
      <path
        d="M60 44 C78 60 95 75 99 88 C99 93 82 97 60 97 C38 97 21 93 21 88 C25 75 42 60 60 44 Z"
        fill={`url(#${id}-pine2)`}
      />
      <path
        d="M27 83 C36 88 46 84 54 88 C62 91 71 85 81 88 C88 90 94 86 97 83 C95 88 81 92 60 92 C39 92 26 88 27 83 Z"
        fill={`url(#${id}-snow)`}
        opacity="0.92"
      />

      {/* Middle tier */}
      <path
        d="M60 30 C74 44 87 56 90 67 C90 71 76 75 60 75 C44 75 30 71 30 67 C33 56 46 44 60 30 Z"
        fill={`url(#${id}-pine1)`}
      />
      <path
        d="M34 62 C41 66 49 63 56 66 C63 69 71 64 78 66 C84 68 87 65 89 62 C87 67 75 70 60 70 C45 70 34 67 34 62 Z"
        fill={`url(#${id}-snow)`}
        opacity="0.95"
      />

      {/* Top tier */}
      <path
        d="M60 17 C69 27 79 38 81 47 C81 51 71 54 60 54 C49 54 39 51 39 47 C41 38 51 27 60 17 Z"
        fill={`url(#${id}-pine1)`}
      />
      <path
        d="M44 43 C49 47 55 44 60 46 C65 48 72 44 77 44 C75 48 68 50 60 50 C52 50 45 48 44 43 Z"
        fill={`url(#${id}-snow)`}
      />

      {/* Garland */}
      <path
        d="M43 47 Q59 56 76 46 M34 66 Q59 78 85 65 M27 85 Q60 98 92 84"
        stroke="#fde047"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeDasharray="1 5"
      />

      {/* Glossy 3D Star */}
      <path
        d="M60 5 L63.5 12.2 L71.4 13.3 L65.7 18.8 L67.1 26.6 L60 22.9 L52.9 26.6 L54.3 18.8 L48.6 13.3 L56.5 12.2 Z"
        fill={`url(#${id}-star)`}
        stroke="#fef08a"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />

      {/* 3D Animated Glowing Ornaments / Lights */}
      <circle cx="52" cy="40" r="4.2" fill={`url(#${id}-red-ball)`} className="hl-tree-bulb b-1" />
      <circle cx="50.7" cy="38.7" r="1.2" fill="#fff" opacity="0.85" />
      <circle cx="67" cy="44" r="3.8" fill={`url(#${id}-gold-ball)`} className="hl-tree-bulb b-2" />
      <circle cx="65.8" cy="42.8" r="1" fill="#fff" opacity="0.85" />
      <circle cx="44" cy="59" r="4.6" fill={`url(#${id}-gold-ball)`} className="hl-tree-bulb b-3" />
      <circle cx="42.5" cy="57.5" r="1.3" fill="#fff" opacity="0.85" />
      <circle cx="71" cy="61" r="4.8" fill={`url(#${id}-red-ball)`} className="hl-tree-bulb b-1" />
      <circle cx="69.4" cy="59.4" r="1.3" fill="#fff" opacity="0.85" />
      <circle cx="57" cy="79" r="5" fill={`url(#${id}-red-ball)`} className="hl-tree-bulb b-2" />
      <circle cx="55.3" cy="77.2" r="1.4" fill="#fff" opacity="0.85" />
      <circle cx="79" cy="80" r="4.4" fill={`url(#${id}-gold-ball)`} className="hl-tree-bulb b-3" />
      <circle cx="77.7" cy="78.7" r="1.2" fill="#fff" opacity="0.85" />

      {/* Cute 3D Gift Boxes at Base */}
      <g transform="translate(22 90)">
        <rect width="18" height="16" rx="3.5" fill={`url(#${id}-red-ball)`} />
        <rect x="7.5" width="3" height="16" fill="#fde047" />
        <rect y="6.5" width="18" height="3" fill="#fde047" />
        <path d="M9 0 C6 -3.5 3 -1 9 1.5 C15 -1 12 -3.5 9 0 Z" fill="#fef08a" />
      </g>
      <g transform="translate(80 91)">
        <rect width="17" height="15" rx="3.5" fill="#1d4ed8" />
        <rect x="7" width="3" height="15" fill="#f8fafc" />
        <rect y="6" width="17" height="3" fill="#f8fafc" />
        <path d="M8.5 0 C5.5 -3 3 -0.5 8.5 1.5 C14 -0.5 11.5 -3 8.5 0 Z" fill="#fde047" />
      </g>
    </svg>
  );
}

export function Reindeer3D({
  size = 82,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('reindeer');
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
        <radialGradient id={`${id}-fur`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#e6a773" />
          <stop offset="55%" stopColor="#b46532" />
          <stop offset="100%" stopColor="#78350f" />
        </radialGradient>
        <radialGradient id={`${id}-muzzle`} cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fff7ed" />
          <stop offset="100%" stopColor="#fed7aa" />
        </radialGradient>
        <radialGradient id={`${id}-nose`} cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="38%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
        <linearGradient id={`${id}-antler`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
        <linearGradient id={`${id}-scarf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="109" rx="28" ry="6" fill="#0f172a" opacity="0.16" />

      {/* Antlers */}
      <path
        d="M44 37 C36 29 33 20 35 12 M36 25 C28 24 24 19 25 14 M39 30 C44 24 44 18 42 14"
        stroke={`url(#${id}-antler)`}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M76 37 C84 29 87 20 85 12 M84 25 C92 24 96 19 95 14 M81 30 C76 24 76 18 78 14"
        stroke={`url(#${id}-antler)`}
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Ears */}
      <ellipse cx="34" cy="44" rx="10" ry="6" transform="rotate(-22 34 44)" fill={`url(#${id}-fur)`} />
      <ellipse cx="86" cy="44" rx="10" ry="6" transform="rotate(22 86 44)" fill={`url(#${id}-fur)`} />
      <ellipse cx="34" cy="44.5" rx="5.5" ry="3" transform="rotate(-22 34 44.5)" fill="#fecaca" opacity="0.6" />
      <ellipse cx="86" cy="44.5" rx="5.5" ry="3" transform="rotate(22 86 44.5)" fill="#fecaca" opacity="0.6" />

      {/* Body */}
      <rect x="41" y="69" width="38" height="34" rx="17" fill={`url(#${id}-fur)`} />
      <ellipse cx="60" cy="87" rx="12" ry="13" fill={`url(#${id}-muzzle)`} opacity="0.9" />

      {/* Legs / Hooves */}
      <rect x="43" y="95" width="11" height="12" rx="5" fill="#451a03" />
      <rect x="66" y="95" width="11" height="12" rx="5" fill="#451a03" />

      {/* Cozy Red Scarf */}
      <path
        d="M38 68 C47 75 73 75 82 68 C84 74 82 79 75 80 C65 82 52 82 43 79 C37 77 36 72 38 68 Z"
        fill={`url(#${id}-scarf)`}
      />
      <path d="M68 75 L76 91 L66 93 L62 77 Z" fill={`url(#${id}-scarf)`} />
      <circle cx="60" cy="79" r="3.6" fill="#facc15" />

      {/* Head */}
      <ellipse cx="60" cy="50" rx="23" ry="21" fill={`url(#${id}-fur)`} />

      {/* Muzzle */}
      <ellipse cx="60" cy="58" rx="14.5" ry="10.5" fill={`url(#${id}-muzzle)`} />

      {/* Eyes */}
      <circle cx="49" cy="45" r="3.4" fill="#1e293b" />
      <circle cx="47.8" cy="43.8" r="1.2" fill="#fff" />
      <circle cx="71" cy="45" r="3.4" fill="#1e293b" />
      <circle cx="69.8" cy="43.8" r="1.2" fill="#fff" />

      {/* Cute blush */}
      <ellipse cx="43" cy="53" rx="3.8" ry="2.2" fill="#fb7185" opacity="0.45" />
      <ellipse cx="77" cy="53" rx="3.8" ry="2.2" fill="#fb7185" opacity="0.45" />

      {/* Shiny Red Rudolph Nose */}
      <circle cx="60" cy="54" r="6" fill={`url(#${id}-nose)`} />
      <ellipse cx="58" cy="51.8" rx="2" ry="1.4" fill="#ffffff" opacity="0.85" />

      {/* Smile */}
      <path
        d="M55.5 62 Q60 65.5 64.5 62"
        stroke="#78350f"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function Snowflake3D({
  size = 44,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('flake');
  const branches = [0, 60, 120, 180, 240, 300];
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
        <linearGradient id={`${id}-ice`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <radialGradient id={`${id}-core`} cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </radialGradient>
      </defs>
      {branches.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 50 50)`}>
          <path
            d="M50 50 L50 12 M50 24 L40 16 M50 24 L60 16 M50 35 L42 29 M50 35 L58 29"
            stroke={`url(#${id}-ice)`}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="50" cy="11" r="3.2" fill="#e0f2fe" />
        </g>
      ))}
      <polygon
        points="50,39 59.5,44.5 59.5,55.5 50,61 40.5,55.5 40.5,44.5"
        fill={`url(#${id}-core)`}
        stroke="#ffffff"
        strokeWidth="2"
      />
      <circle cx="50" cy="50" r="4" fill="#ffffff" />
    </svg>
  );
}

export function SantaHat3D({
  size = 34,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('hat');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-red`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id={`${id}-fur`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      <path
        d="M12 41 C15 21 31 11 49 16 C52 21 52 29 53 33 C47 28 39 27 42 41 Z"
        fill={`url(#${id}-red)`}
      />
      <rect x="8" y="38" width="39" height="12" rx="6" fill={`url(#${id}-fur)`} />
      <circle cx="53" cy="34" r="6.5" fill={`url(#${id}-fur)`} />
      <circle cx="51" cy="32" r="2" fill="#ffffff" />
    </svg>
  );
}

export function TetLantern3D({
  size = 76,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('lantern');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ca8a04" />
          <stop offset="50%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
      </defs>
      <line x1="50" y1="2" x2="50" y2="18" stroke={`url(#${id}-gold)`} strokeWidth="3" strokeLinecap="round" />
      <rect x="36" y="16" width="28" height="7" rx="3.5" fill={`url(#${id}-gold)`} />
      <ellipse cx="50" cy="51" rx="31" ry="29" fill={`url(#${id}-body)`} />
      <ellipse cx="50" cy="51" rx="19" ry="28.5" stroke="#fbbf24" strokeWidth="1.4" opacity="0.55" />
      <ellipse cx="50" cy="51" rx="8" ry="29" stroke="#fde047" strokeWidth="1.2" opacity="0.45" />
      <ellipse cx="38" cy="39" rx="7" ry="10" transform="rotate(-18 38 39)" fill="#ffffff" opacity="0.24" />
      <circle cx="50" cy="51" r="8" fill="#fef08a" opacity="0.28" />
      <rect x="37" y="78" width="26" height="7" rx="3.5" fill={`url(#${id}-gold)`} />
      <path d="M44 85 L41 112 M50 85 L50 116 M56 85 L59 112" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="50" cy="91" r="4" fill="#ef4444" stroke="#fde047" strokeWidth="1.5" />
    </svg>
  );
}

export function TetBlossom3D({
  size = 78,
  variant = 'mai',
  className = '',
}: {
  size?: number;
  variant?: 'mai' | 'dao';
  className?: string;
}) {
  const id = useSvgId('blossom');
  const petals = [0, 72, 144, 216, 288];
  const isMai = variant === 'mai';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 110"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-petal`} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor={isMai ? '#fef9c3' : '#fce7f3'} />
          <stop offset="55%" stopColor={isMai ? '#facc15' : '#f472b6'} />
          <stop offset="100%" stopColor={isMai ? '#d97706' : '#db2777'} />
        </radialGradient>
        <linearGradient id={`${id}-branch`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>

      <path
        d="M12 92 C35 76 58 60 95 28 M48 68 C52 54 55 44 65 36 M63 54 C74 54 84 52 93 56"
        stroke={`url(#${id}-branch)`}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse cx="83" cy="36" rx="8" ry="4" transform="rotate(-30 83 36)" fill="#22c55e" />
      <ellipse cx="42" cy="70" rx="7" ry="3.5" transform="rotate(20 42 70)" fill="#16a34a" />

      {/* Main flower */}
      <g transform="translate(56 49)">
        {petals.map((a) => (
          <ellipse
            key={a}
            cx="0"
            cy="-13"
            rx="9"
            ry="12"
            transform={`rotate(${a})`}
            fill={`url(#${id}-petal)`}
          />
        ))}
        <circle cx="0" cy="0" r="5.5" fill={isMai ? '#b45309' : '#fef08a'} />
        <circle cx="-1.5" cy="-1.5" r="2" fill="#fef9c3" />
      </g>

      {/* Secondary bud/flower */}
      <g transform="translate(82 56) scale(0.68)">
        {petals.map((a) => (
          <ellipse
            key={a}
            cx="0"
            cy="-12"
            rx="8.5"
            ry="11"
            transform={`rotate(${a})`}
            fill={`url(#${id}-petal)`}
          />
        ))}
        <circle cx="0" cy="0" r="5" fill={isMai ? '#b45309' : '#fef08a'} />
      </g>
    </svg>
  );
}

export function TetEnvelopeAndCoins3D({
  size = 82,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('lixi');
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
        <linearGradient id={`${id}-env`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f43f5e" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id={`${id}-flap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <radialGradient id={`${id}-coin`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="108" rx="35" ry="7" fill="#0f172a" opacity="0.16" />

      {/* Back lucky envelope */}
      <g transform="rotate(-9 55 58)">
        <rect x="26" y="18" width="52" height="78" rx="10" fill={`url(#${id}-env)`} stroke="#fbbf24" strokeWidth="2.4" />
        <path d="M26 30 Q52 50 78 30 L78 24 Q52 38 26 24 Z" fill={`url(#${id}-flap)`} stroke="#fde047" strokeWidth="1.5" />
        <circle cx="52" cy="56" r="11" fill={`url(#${id}-coin)`} />
        <rect x="48.5" y="52.5" width="7" height="7" rx="1" fill="#b91c1c" />
      </g>

      {/* 3D Gold Coins Stack */}
      <g transform="translate(65 72)">
        <ellipse cx="20" cy="24" rx="15" ry="7" fill="#b45309" />
        <ellipse cx="20" cy="20" rx="15" ry="7" fill={`url(#${id}-coin)`} />
        <ellipse cx="20" cy="14" rx="15" ry="7" fill="#b45309" />
        <ellipse cx="20" cy="10" rx="15" ry="7" fill={`url(#${id}-coin)`} />
        <rect x="16.5" y="7.5" width="7" height="5" rx="1" fill="#b45309" />
      </g>

      {/* Sparkles */}
      <path d="M92 22 L94 27 L99 29 L94 31 L92 36 L90 31 L85 29 L90 27 Z" fill="#facc15" />
      <path d="M22 34 L23.5 37.5 L27 39 L23.5 40.5 L22 44 L20.5 40.5 L17 39 L20.5 37.5 Z" fill="#fde047" />
    </svg>
  );
}

export function SantaSleighVector({
  width = 210,
  className = '',
}: {
  width?: number;
  className?: string;
}) {
  const id = useSvgId('sleigh');
  const height = Math.round(width * 0.42);
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 260 110"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <radialGradient id={`${id}-fur`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#e6a773" />
          <stop offset="60%" stopColor="#b46532" />
          <stop offset="100%" stopColor="#78350f" />
        </radialGradient>
        <radialGradient id={`${id}-nose`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fecaca" />
          <stop offset="40%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
      </defs>

      {/* Magic stardust trail behind sleigh */}
      <circle cx="14" cy="70" r="3" fill="#fef08a" opacity="0.65" />
      <circle cx="28" cy="60" r="2.2" fill="#fde047" opacity="0.75" />
      <path d="M40 72 L42 76 L46 78 L42 80 L40 84 L38 80 L34 78 L38 76 Z" fill="#fef08a" opacity="0.85" />
      <path d="M18 52 L19.5 55 L22.5 56.5 L19.5 58 L18 61 L16.5 58 L13.5 56.5 L16.5 55 Z" fill="#bae6fd" opacity="0.8" />

      {/* Reins */}
      <path
        d="M94 56 Q135 64 176 54 M94 58 Q145 66 214 52"
        stroke="#fde047"
        strokeWidth="1.6"
        strokeDasharray="2 2"
        opacity="0.9"
      />

      {/* Sleigh Runners */}
      <path
        d="M42 86 L108 86 C118 86 122 77 115 73 M56 76 L54 86 M95 76 L97 86"
        stroke={`url(#${id}-gold)`}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Gift Sack in Sleigh */}
      <ellipse cx="64" cy="52" rx="14" ry="16" fill="#15803d" />
      <rect x="59" y="34" width="10" height="5" rx="2" fill="#facc15" />

      {/* Santa Claus */}
      <circle cx="85" cy="49" r="11" fill={`url(#${id}-red)`} />
      <circle cx="86" cy="35" r="7.5" fill="#fed7aa" />
      <path d="M79 37 Q86 48 94 37 Z" fill="#ffffff" />
      <path d="M79 31 C80 22 89 20 96 26 L92 31 Z" fill={`url(#${id}-red)`} />
      <rect x="78" y="29" width="16" height="4" rx="2" fill="#ffffff" />
      <circle cx="97" cy="27" r="2.8" fill="#ffffff" />

      {/* Sleigh Body */}
      <path
        d="M46 53 C48 74 62 78 86 78 C100 78 109 69 111 58 L98 58 C94 64 87 65 78 62 L58 51 Z"
        fill={`url(#${id}-red)`}
        stroke="#fde047"
        strokeWidth="1.8"
      />

      {/* Second Reindeer (background) */}
      <g transform="translate(142 36) scale(0.86)">
        <ellipse cx="26" cy="32" rx="17" ry="10" fill="#92400e" />
        <path d="M36 25 L43 13" stroke="#92400e" strokeWidth="8" strokeLinecap="round" />
        <circle cx="46" cy="13" r="8" fill="#92400e" />
        <path d="M44 6 L42 -3 M47 5 L51 -2" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 40 L10 53 M34 40 L42 52" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Lead Rudolph Reindeer */}
      <g transform="translate(182 32)">
        <ellipse cx="26" cy="32" rx="18" ry="10.5" fill={`url(#${id}-fur)`} />
        <path d="M36 25 L43 12" stroke={`url(#${id}-fur)`} strokeWidth="9" strokeLinecap="round" />
        <ellipse cx="47" cy="12" rx="9.5" ry="8" fill={`url(#${id}-fur)`} />
        <ellipse cx="53" cy="14" rx="5.5" ry="4" fill="#fde6cd" />
        <circle cx="58" cy="12.5" r="3.6" fill={`url(#${id}-nose)`} className="hl-rudolph-nose" />
        <circle cx="57" cy="11.5" r="1.1" fill="#ffffff" opacity="0.9" />
        <circle cx="47" cy="10" r="1.5" fill="#0f172a" />
        {/* Antlers */}
        <path
          d="M44 5 L41 -6 M41 -2 L36 -5 M47 4 L51 -6 M50 -2 L55 -4"
          stroke="#5c2f10"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Scarf */}
        <path d="M34 21 Q41 25 46 21" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
        {/* Galloping legs */}
        <path
          d="M15 40 L6 52 M22 40 L17 55 M33 40 L43 50 M38 39 L48 45"
          stroke="#78350f"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function Snowman3D({
  size = 76,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('snowman');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-snow`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </radialGradient>
        <linearGradient id={`${id}-scarf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>
      <ellipse cx="55" cy="111" rx="30" ry="6" fill="#0f172a" opacity="0.16" />
      <circle cx="55" cy="84" r="25" fill={`url(#${id}-snow)`} />
      <circle cx="55" cy="49" r="18" fill={`url(#${id}-snow)`} />
      {/* Top Hat */}
      <rect x="37" y="29" width="36" height="5" rx="2.5" fill="#1e293b" />
      <rect x="43" y="11" width="24" height="20" rx="4" fill="#0f172a" />
      <rect x="43" y="24" width="24" height="5" fill="#dc2626" />
      {/* Scarf */}
      <rect x="38" y="61" width="34" height="8" rx="4" fill={`url(#${id}-scarf)`} />
      <path d="M60 66 L69 83 L59 85 L54 68 Z" fill={`url(#${id}-scarf)`} />
      {/* Face */}
      <circle cx="49" cy="45" r="2.5" fill="#0f172a" />
      <circle cx="61" cy="45" r="2.5" fill="#0f172a" />
      <path d="M55 48 L69 51 L55 54 Z" fill="#f97316" />
      {/* Buttons */}
      <circle cx="55" cy="77" r="2.4" fill="#1e293b" />
      <circle cx="55" cy="87" r="2.4" fill="#1e293b" />
      <circle cx="55" cy="97" r="2.4" fill="#1e293b" />
      {/* Twig Arms */}
      <path d="M32 77 L17 65 M22 69 L18 61" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M78 77 L93 65 M88 69 L92 61" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function ChristmasBell3D({
  size = 56,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const id = useSvgId('bell');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 90 90"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-gold`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
      </defs>
      <g transform="rotate(-18 34 48)">
        <path d="M22 58 C22 40 28 32 34 32 C40 32 46 40 46 58 L50 64 L18 64 Z" fill={`url(#${id}-gold)`} />
        <circle cx="34" cy="65" r="4" fill="#92400e" />
      </g>
      <g transform="rotate(18 56 48)">
        <path d="M44 58 C44 40 50 32 56 32 C62 32 68 40 68 58 L72 64 L40 64 Z" fill={`url(#${id}-gold)`} />
        <circle cx="56" cy="65" r="4" fill="#92400e" />
      </g>
      {/* Holly Leaves & Crimson Bow */}
      <ellipse cx="36" cy="24" rx="9" ry="5" transform="rotate(-25 36 24)" fill="#15803d" />
      <ellipse cx="54" cy="24" rx="9" ry="5" transform="rotate(25 54 24)" fill="#166534" />
      <path d="M45 25 C34 15 28 24 38 30 Z M45 25 C56 15 62 24 52 30 Z" fill="#dc2626" />
      <circle cx="45" cy="26" r="4" fill="#ef4444" />
    </svg>
  );
}

export function SnowDriftCap({
  className = '',
}: {
  className?: string;
}) {
  const id = useSvgId('snowcap');
  return (
    <svg
      viewBox="0 0 600 30"
      preserveAspectRatio="none"
      fill="none"
      className={`hl-snow-drift-svg ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#dbeafe" />
        </linearGradient>
      </defs>
      {/* Soft shadow under settled snow */}
      <path
        d="M0 10 C38 19 64 7 104 14 C146 21 182 9 224 15 C268 21 304 8 348 15 C392 22 434 10 476 16 C518 22 558 10 600 13 L600 0 L0 0 Z"
        fill="#0f172a"
        opacity="0.08"
        transform="translate(0 2.5)"
      />
      {/* Main puffy snow ledge */}
      <path
        d="M0 10 C38 19 64 7 104 14 C146 21 182 9 224 15 C268 21 304 8 348 15 C392 22 434 10 476 16 C518 22 558 10 600 13 L600 0 L0 0 Z"
        fill={`url(#${id}-fill)`}
      />
      {/* Delicate crystal icicles hanging at corners */}
      <path d="M36 13 L39 24 L42 13 Z" fill="#e0f2fe" opacity="0.92" />
      <path d="M52 12 L54 20 L56 12 Z" fill="#bae6fd" opacity="0.85" />
      <path d="M538 14 L541 25 L544 14 Z" fill="#e0f2fe" opacity="0.92" />
      <path d="M555 12 L557 19 L559 12 Z" fill="#bae6fd" opacity="0.85" />
      {/* Top specular frost edge */}
      <path
        d="M4 2 L596 2"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
}

export function YearMedallion3D({
  year,
  preset,
  label,
}: {
  year: number;
  preset: SiteThemePreset;
  label?: string;
}) {
  if (preset === 'default') return null;
  const display = label?.trim() || (preset === 'noel' ? `Noel ${year}` : `Tết ${year}`);
  return (
    <span className={`hl-year-medallion is-${preset}`} aria-label={display}>
      <span className="hl-year-medallion-icon" aria-hidden="true">
        {preset === 'noel' ? <Snowflake3D size={20} /> : <span className="hl-coin-dot" />}
      </span>
      <span className="hl-year-medallion-text">{display}</span>
    </span>
  );
}

export {
  NoelTreeDetailed3D,
  NoelPineFoliage3D,
  NoelPinecone3D,
} from './noel/NoelTreeAndFoliageVectors';
export {
  NoelLamp3D,
  NoelLedGarland3D,
  NoelBell3D,
  NoelBauble3D,
  type NoelBaubleVariant,
} from './noel/NoelLightsAndOrnaments';
export {
  NoelSnowman3D,
  type NoelSnowman3DProps,
} from './noel/NoelSnowmanVector';
