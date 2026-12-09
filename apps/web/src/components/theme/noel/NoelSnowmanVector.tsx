import { useId } from 'react';

export interface NoelSnowman3DProps {
  size?: number;
  className?: string;
}

export function NoelSnowman3D({ size = 96, className = '' }: NoelSnowman3DProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = `noel-snowman-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      className={className || undefined}
      aria-hidden="true"
    >
      <defs>
        {/* Atmospheric winter glow & snow mound shadows */}
        <radialGradient id={`${id}-aura`} cx="50%" cy="54%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.22" />
          <stop offset="62%" stopColor="#bae6fd" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-ground-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.3" />
          <stop offset="58%" stopColor="#0f172a" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-mound`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#eff6ff" />
          <stop offset="100%" stopColor="#c6ddf7" />
        </linearGradient>

        {/* 3D snow spheres & crisp icy rim lighting */}
        <radialGradient id={`${id}-snow`} cx="34%" cy="26%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor="#f8fafc" />
          <stop offset="70%" stopColor="#e2eefb" />
          <stop offset="90%" stopColor="#bfd7f2" />
          <stop offset="100%" stopColor="#9dbce0" />
        </radialGradient>
        <radialGradient id={`${id}-snow-head`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#f8fafc" />
          <stop offset="74%" stopColor="#e6f0fc" />
          <stop offset="100%" stopColor="#bfd7f2" />
        </radialGradient>
        <linearGradient id={`${id}-ice-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#bae6fd" />
          <stop offset="78%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
        <linearGradient id={`${id}-sphere-shadow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b5984" stopOpacity="0.26" />
          <stop offset="60%" stopColor="#64748b" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#64748b" stopOpacity="0" />
        </linearGradient>

        {/* Top hat, ribbon & holly sprig */}
        <linearGradient id={`${id}-hat-crown`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0b1120" />
          <stop offset="24%" stopColor="#1e293b" />
          <stop offset="40%" stopColor="#334155" />
          <stop offset="68%" stopColor="#182132" />
          <stop offset="100%" stopColor="#050811" />
        </linearGradient>
        <linearGradient id={`${id}-hat-brim`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="45%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
        <linearGradient id={`${id}-hat-ribbon`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7f1d1d" />
          <stop offset="28%" stopColor="#dc2626" />
          <stop offset="48%" stopColor="#ef4444" />
          <stop offset="75%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <linearGradient id={`${id}-holly-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="48%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#14532d" />
        </linearGradient>
        <radialGradient id={`${id}-berry`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="38%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>

        {/* Knitted crimson-and-gold scarf */}
        <linearGradient id={`${id}-scarf-red`} x1="0" y1="0" x2="1" y2="0.55">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="38%" stopColor="#dc2626" />
          <stop offset="76%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
        <linearGradient id={`${id}-scarf-gold`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>

        {/* Face features, coal & twig arms */}
        <radialGradient id={`${id}-cheek`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fb7185" stopOpacity="0.62" />
          <stop offset="58%" stopColor="#fda4af" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#fda4af" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-carrot`} x1="0.2" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="28%" stopColor="#fb923c" />
          <stop offset="68%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>
        <radialGradient id={`${id}-coal`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="45%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
        <linearGradient id={`${id}-twig`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a16207" />
          <stop offset="48%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>

        {/* Candy cane & golden star sparkle */}
        <linearGradient id={`${id}-cane-white`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={`${id}-cane-red`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="45%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <radialGradient id={`${id}-star-gold`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </radialGradient>

        {/* Clip paths for crisp internal shading and stripes */}
        <clipPath id={`${id}-clip-bottom`}>
          <ellipse cx="70" cy="107.5" rx="28.5" ry="22.5" />
        </clipPath>
        <clipPath id={`${id}-clip-torso`}>
          <ellipse cx="70" cy="80" rx="22" ry="18.5" />
        </clipPath>
        <clipPath id={`${id}-clip-head`}>
          <ellipse cx="70" cy="48.5" rx="18.5" ry="17" />
        </clipPath>
        <clipPath id={`${id}-clip-collar`}>
          <path d="M51.5 62 C62 65.8 78 65.8 88.5 62 C90.8 63.5 90.8 68.5 88.8 70.5 C77.5 74.2 62.5 74.2 51.2 70.5 C49.2 68.5 49.2 63.5 51.5 62 Z" />
        </clipPath>
        <clipPath id={`${id}-clip-tail`}>
          <path d="M54 67.5 C51.5 76 48.5 86.5 46.5 94.5 C50.5 96.2 56 96.5 60.2 95.2 C61.5 87.5 62.5 77.5 63 68 Z" />
        </clipPath>
        <clipPath id={`${id}-clip-crown`}>
          <path d="M53.2 32.6 C52.8 25 51.5 17 50.2 10.5 C58 8.4 80 8.4 87.8 10.5 C86.5 17 85.2 25 84.8 32.6 C75 34.4 63 34.4 53.2 32.6 Z" />
        </clipPath>
        <clipPath id={`${id}-clip-cane`}>
          <path d="M104.9 88 L104.9 59 A9.6 9.6 0 0 1 124.1 59 L124.1 61.5 A3.1 3.1 0 0 1 117.9 61.5 L117.9 59 A3.4 3.4 0 0 0 111.1 59 L111.1 88 A3.1 3.1 0 0 1 104.9 88 Z" />
        </clipPath>
      </defs>

      {/* Soft wintry halo */}
      <circle cx="70" cy="76" r="56" fill={`url(#${id}-aura)`} />

      {/* Ground shadow & sculpted snow mound underneath */}
      <ellipse cx="70" cy="133.5" rx="44" ry="5.5" fill={`url(#${id}-ground-shadow)`} />
      <path
        d="M22 130.5 C33 122.5 50 121.5 70 123 C90 121.5 107 122.5 118 130.5 C106 135.8 88 137.2 70 137.2 C52 137.2 34 135.8 22 130.5 Z"
        fill={`url(#${id}-mound)`}
      />
      <path
        d="M26 129.8 C36 124 48 122.8 60 123.5"
        stroke="#ffffff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.88"
      />
      <ellipse cx="70" cy="129.2" rx="27" ry="4.4" fill="#94a3b8" opacity="0.28" />
      <circle cx="33" cy="129.5" r="1.1" fill="#ffffff" opacity="0.85" />
      <circle cx="106" cy="130" r="1" fill="#ffffff" opacity="0.8" />

      {/* Bottom 3D snow sphere */}
      <g clipPath={`url(#${id}-clip-bottom)`}>
        <ellipse cx="70" cy="107.5" rx="28.5" ry="22.5" fill={`url(#${id}-snow)`} />
        <ellipse
          cx="56"
          cy="98"
          rx="11"
          ry="7.5"
          transform="rotate(-18 56 98)"
          fill="#ffffff"
          opacity="0.65"
        />
        <path
          d="M76 127.5 C88 125.5 95.5 117.5 96.5 107.5"
          stroke="#e0f2fe"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <ellipse cx="70" cy="90" rx="22.5" ry="9" fill={`url(#${id}-sphere-shadow)`} />
        <ellipse cx="53" cy="98" rx="7.5" ry="3.5" fill="#64748b" opacity="0.16" />
      </g>
      <ellipse
        cx="70"
        cy="107.5"
        rx="28.5"
        ry="22.5"
        stroke={`url(#${id}-ice-rim)`}
        strokeWidth="1.25"
        opacity="0.88"
      />

      {/* Left waving twig arm */}
      <g>
        <path
          d="M50.2 75.2 C42 70.5 33.5 65 25 58.2 C23.8 57.5 23 59.2 24.2 60.4 C32.5 67.2 41.2 73 49.6 78.8 Z"
          fill={`url(#${id}-twig)`}
        />
        <path
          d="M28.5 61.8 Q27 56.5 28.5 52.5 M26.5 60.5 Q22 61.5 19.5 63.5 M38.5 68.2 Q38 63.5 39.5 60.5"
          stroke="#6b3410"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M48 74.5 C40.5 70 33.5 65.5 26 59.5"
          stroke="#b4692e"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Tiny tuft of snow perched on twig elbow */}
        <path
          d="M36.2 67.2 C37.5 65.2 41.2 65.2 42.8 67.6 C40.5 68.5 38 68.2 36.2 67.2 Z"
          fill="#ffffff"
          stroke="#dbeafe"
          strokeWidth="0.5"
        />
      </g>

      {/* Right twig arm (back branch behind candy cane) */}
      <g>
        <path
          d="M89.8 75.5 C97 74.5 103.5 73.2 109.5 71.5 C111 71.2 111.5 73.2 110 73.8 C103.8 75.8 97.2 77.5 90.2 79 Z"
          fill={`url(#${id}-twig)`}
        />
        <path
          d="M107.5 73 Q112 72.5 114.5 70 M97.5 75.2 Q98 70.5 96.5 67.5"
          stroke="#6b3410"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M91.5 76 C97.5 74.8 103.5 73.6 108.5 72.2"
          stroke="#b4692e"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>

      {/* Middle 3D torso snow sphere */}
      <g clipPath={`url(#${id}-clip-torso)`}>
        <ellipse cx="70" cy="80" rx="22" ry="18.5" fill={`url(#${id}-snow)`} />
        <ellipse
          cx="59"
          cy="74"
          rx="8.5"
          ry="5.5"
          transform="rotate(-20 59 74)"
          fill="#ffffff"
          opacity="0.62"
        />
        <path
          d="M76 96 C85 93.5 90.2 87 90.5 79"
          stroke="#e0f2fe"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.5"
        />
        <ellipse cx="70" cy="65.5" rx="21" ry="7.5" fill={`url(#${id}-sphere-shadow)`} />
        <path
          d="M53 68 C51 79 49 89 47 98 L62 98 C62 88 63 77 63 68 Z"
          fill="#64748b"
          opacity="0.16"
        />
      </g>
      <ellipse
        cx="70"
        cy="80"
        rx="22"
        ry="18.5"
        stroke={`url(#${id}-ice-rim)`}
        strokeWidth="1.2"
        opacity="0.88"
      />

      {/* Festive candy cane held by right twig arm */}
      <g transform="rotate(14 109 73)">
        <g clipPath={`url(#${id}-clip-cane)`}>
          <rect x="103" y="48" width="24" height="45" fill={`url(#${id}-cane-white)`} />
          <g stroke={`url(#${id}-cane-red)`} strokeWidth="3.8">
            <path d="M101 55 L128 45" />
            <path d="M101 63 L128 53" />
            <path d="M101 71 L128 61" />
            <path d="M101 79 L128 69" />
            <path d="M101 87 L128 77" />
            <path d="M101 95 L128 85" />
          </g>
          {/* Glossy specular sheen along candy cane */}
          <path
            d="M106.5 87 L106.5 59 A7.9 7.9 0 0 1 121.8 57.5"
            stroke="#ffffff"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.78"
          />
        </g>
        <path
          d="M104.9 88 L104.9 59 A9.6 9.6 0 0 1 124.1 59 L124.1 61.5 A3.1 3.1 0 0 1 117.9 61.5 L117.9 59 A3.4 3.4 0 0 0 111.1 59 L111.1 88 A3.1 3.1 0 0 1 104.9 88 Z"
          stroke="#991b1b"
          strokeWidth="0.6"
          strokeOpacity="0.35"
        />
        {/* Dainty emerald & gold ribbon bow on candy cane */}
        <path d="M107.8 64.5 C103.5 61.5 102.2 65 106.5 66.4 Z" fill="#16a34a" />
        <path d="M108.4 64.5 C112.7 61.5 114 65 109.7 66.4 Z" fill="#15803d" />
        <path
          d="M107.6 65.8 L105.6 69.8 M108.6 65.8 L110.6 69.8"
          stroke="#15803d"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="108.1" cy="65.2" r="1.4" fill="#facc15" />
      </g>

      {/* Front twig finger wrapping around candy cane */}
      <path
        d="M104.8 73.8 C108 72.6 110.8 72.5 112.5 74.2"
        stroke="#5c2d0c"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M105.4 73.3 C108 72.4 110.2 72.3 111.6 73.4"
        stroke="#b4692e"
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Faceted 3D coal buttons */}
      {[
        { cx: 71.5, cy: 80.5, r: 2.7 },
        { cx: 71.5, cy: 91.2, r: 2.9 },
        { cx: 71.5, cy: 105.2, r: 3.1 },
      ].map((btn) => (
        <g key={btn.cy}>
          <ellipse cx={btn.cx + 0.5} cy={btn.cy + 1.1} rx={btn.r} ry={btn.r * 0.85} fill="#64748b" opacity="0.3" />
          <circle cx={btn.cx} cy={btn.cy} r={btn.r} fill={`url(#${id}-coal)`} />
          <path
            d={`M${btn.cx - btn.r * 0.45} ${btn.cy - btn.r * 0.35} L${btn.cx - btn.r * 0.1} ${btn.cy - btn.r * 0.58} L${btn.cx + btn.r * 0.25} ${btn.cy - btn.r * 0.2}`}
            stroke="#94a3b8"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.6"
          />
        </g>
      ))}

      {/* Cozy knitted crimson-and-gold striped scarf */}
      <g>
        {/* Dangling scarf tail */}
        <g clipPath={`url(#${id}-clip-tail)`}>
          <path
            d="M54 67.5 C51.5 76 48.5 86.5 46.5 94.5 C50.5 96.2 56 96.5 60.2 95.2 C61.5 87.5 62.5 77.5 63 68 Z"
            fill={`url(#${id}-scarf-red)`}
          />
          <path d="M50 76.2 Q56.5 78.2 63 76.2 L62.7 79.8 Q56.2 81.8 49.4 79.8 Z" fill={`url(#${id}-scarf-gold)`} />
          <path d="M47.4 86.5 Q54 88.5 61.5 86.5 L61 90.2 Q53.6 92.2 46.8 90.2 Z" fill={`url(#${id}-scarf-gold)`} />
          {/* Knitted yarn texture lines */}
          <path
            d="M49 82.8 Q55 84.5 61.5 82.8 M47 92.8 Q53.5 94.5 60 92.8 M51 73 Q56.5 74.5 62 73"
            stroke="#7f1d1d"
            strokeWidth="0.75"
            strokeDasharray="1.8 1.6"
            opacity="0.55"
          />
          <path
            d="M53.5 70 C51.5 78 49 87 47.4 94"
            stroke="#fca5a5"
            strokeWidth="0.9"
            opacity="0.4"
          />
        </g>

        {/* Dangling yarn tassels */}
        <g strokeLinecap="round">
          <line x1="47.5" y1="94.8" x2="45.8" y2="101.2" stroke="#b91c1c" strokeWidth="1.5" />
          <line x1="50.4" y1="95.5" x2="49.4" y2="102.2" stroke="#facc15" strokeWidth="1.5" />
          <line x1="53.3" y1="95.8" x2="53.0" y2="102.5" stroke="#dc2626" strokeWidth="1.5" />
          <line x1="56.2" y1="95.6" x2="56.8" y2="102.0" stroke="#facc15" strokeWidth="1.5" />
          <line x1="59.0" y1="95.1" x2="60.2" y2="101.0" stroke="#b91c1c" strokeWidth="1.5" />
        </g>
        <circle cx="45.8" cy="101.4" r="0.9" fill="#991b1b" />
        <circle cx="49.4" cy="102.4" r="0.9" fill="#eab308" />
        <circle cx="53.0" cy="102.7" r="0.9" fill="#b91c1c" />
        <circle cx="56.8" cy="102.2" r="0.9" fill="#eab308" />
        <circle cx="60.2" cy="101.2" r="0.9" fill="#991b1b" />

        {/* Scarf collar wrap */}
        <g clipPath={`url(#${id}-clip-collar)`}>
          <path
            d="M51.5 62 C62 65.8 78 65.8 88.5 62 C90.8 63.5 90.8 68.5 88.8 70.5 C77.5 74.2 62.5 74.2 51.2 70.5 C49.2 68.5 49.2 63.5 51.5 62 Z"
            fill={`url(#${id}-scarf-red)`}
          />
          {/* Gold knit stripes wrapping around collar */}
          <path d="M55.2 62.8 L58.4 63.8 L56.4 72.6 L53.2 71.8 Z" fill={`url(#${id}-scarf-gold)`} />
          <path d="M64.2 64.6 L67.6 64.9 L66.6 73.6 L63.2 73.3 Z" fill={`url(#${id}-scarf-gold)`} />
          <path d="M73.2 64.9 L76.6 64.6 L77.6 73.3 L74.2 73.6 Z" fill={`url(#${id}-scarf-gold)`} />
          <path d="M82.2 63.8 L85.4 62.8 L87.2 71.8 L84.0 72.6 Z" fill={`url(#${id}-scarf-gold)`} />
          {/* Knitted rib texture & plush top rim */}
          <path
            d="M51 67 C62 70.4 78 70.4 89 67"
            stroke="#7f1d1d"
            strokeWidth="0.8"
            strokeDasharray="2 1.8"
            opacity="0.45"
          />
          <path
            d="M52 63 C62 66.6 78 66.6 88 63"
            stroke="#fca5a5"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.45"
          />
        </g>

        {/* Knitted scarf knot */}
        <ellipse cx="57" cy="70.2" rx="6" ry="3.8" fill="#7f1d1d" opacity="0.38" />
        <path
          d="M51.5 65.5 C54 63.8 60.5 64.2 62 67 C63 70.2 60.8 73.2 56.5 73.2 C52.2 73.2 50.2 70.2 51.5 65.5 Z"
          fill={`url(#${id}-scarf-red)`}
        />
        <path
          d="M53.8 65.4 C56.2 64.8 58.2 65 59.6 66.2 C58.6 69.2 57.6 71.4 56 72.8 C54.2 72.6 53 71.2 52.8 69.2 Z"
          fill={`url(#${id}-scarf-gold)`}
          opacity="0.92"
        />
        <path
          d="M53 66 C55.5 65 58.5 65.2 60.5 66.8"
          stroke="#fecaca"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* Head 3D snow sphere */}
      <g clipPath={`url(#${id}-clip-head)`}>
        <ellipse cx="70" cy="48.5" rx="18.5" ry="17" fill={`url(#${id}-snow-head)`} />
        <ellipse
          cx="60"
          cy="41.5"
          rx="7"
          ry="4.5"
          transform="rotate(-22 60 41.5)"
          fill="#ffffff"
          opacity="0.65"
        />
        <path
          d="M75 63.2 C82.5 61.2 86.8 55.8 87.2 49"
          stroke="#e0f2fe"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.55"
        />
        {/* Soft cast shadow from tilted hat brim */}
        <ellipse
          cx="69"
          cy="34.5"
          rx="19"
          ry="5.5"
          transform="rotate(-6 69 34.5)"
          fill="#3b5984"
          opacity="0.24"
        />
      </g>
      <ellipse
        cx="70"
        cy="48.5"
        rx="18.5"
        ry="17"
        stroke={`url(#${id}-ice-rim)`}
        strokeWidth="1.2"
        opacity="0.9"
      />

      {/* Rosy cheeks */}
      <ellipse cx="58" cy="51.2" rx="4.1" ry="2.5" fill={`url(#${id}-cheek)`} />
      <ellipse cx="81.8" cy="51" rx="3.7" ry="2.3" fill={`url(#${id}-cheek)`} />

      {/* Shiny eyes with specular catchlights */}
      <g>
        <circle cx="63.8" cy="46.1" r="3.1" fill="#cbd5e1" opacity="0.38" />
        <circle cx="63.8" cy="45.8" r="2.65" fill={`url(#${id}-coal)`} />
        <circle cx="62.9" cy="44.8" r="1.0" fill="#ffffff" />
        <circle cx="64.7" cy="46.7" r="0.45" fill="#bae6fd" />

        <circle cx="76.8" cy="45.9" r="3.0" fill="#cbd5e1" opacity="0.38" />
        <circle cx="76.8" cy="45.6" r="2.55" fill={`url(#${id}-coal)`} />
        <circle cx="75.9" cy="44.6" r="0.95" fill="#ffffff" />
        <circle cx="77.6" cy="46.5" r="0.42" fill="#bae6fd" />
      </g>

      {/* Cheerful coal pebble smile */}
      <g>
        <circle cx="63.2" cy="55.2" r="1.15" fill={`url(#${id}-coal)`} />
        <circle cx="66.6" cy="57.1" r="1.2" fill={`url(#${id}-coal)`} />
        <circle cx="70.5" cy="57.8" r="1.25" fill={`url(#${id}-coal)`} />
        <circle cx="74.4" cy="57.1" r="1.2" fill={`url(#${id}-coal)`} />
        <circle cx="77.6" cy="55.2" r="1.1" fill={`url(#${id}-coal)`} />
      </g>

      {/* 3D orange carrot nose */}
      <g>
        <path
          d="M70.5 52.3 C76 53.6 82 54.4 86.2 53.5 C82.5 55.3 75.5 55.2 70 53.2 Z"
          fill="#64748b"
          opacity="0.28"
        />
        <ellipse cx="70.6" cy="49.5" rx="2.1" ry="2.9" fill="#c2410c" opacity="0.25" />
        <path
          d="M70.4 46.5 C75.5 47.4 82 49.4 86.5 51.4 C87.6 51.9 87.5 53.2 86.2 53.4 C81.5 53.8 75 53.3 70.2 52.5 C68.7 51.8 68.8 47.2 70.4 46.5 Z"
          fill={`url(#${id}-carrot)`}
        />
        <path
          d="M73.5 47.6 Q74.3 49.8 73.4 52.3 M77.5 48.7 Q78.2 50.5 77.3 52.7 M81.5 49.9 Q82 51.4 81.2 53"
          stroke="#9a3412"
          strokeWidth="0.75"
          strokeLinecap="round"
          opacity="0.48"
        />
        <path
          d="M71.2 47.5 C75.5 48.2 80.5 49.7 84.5 51.2"
          stroke="#ffedd5"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.82"
        />
      </g>

      {/* Jaunty black top hat with red ribbon & holly sprig */}
      <g transform="rotate(-6 69 33)">
        <ellipse cx="69" cy="34.2" rx="24.5" ry="4.4" fill="#020617" opacity="0.55" />
        <path
          d="M44.5 32.8 C44.5 29.5 93.5 29.5 93.5 32.8 C93.5 36.8 44.5 36.8 44.5 32.8 Z"
          fill={`url(#${id}-hat-brim)`}
          stroke="#64748b"
          strokeWidth="0.7"
          strokeOpacity="0.6"
        />

        {/* Hat crown & red ribbon */}
        <g clipPath={`url(#${id}-clip-crown)`}>
          <path
            d="M53.2 32.6 C52.8 25 51.5 17 50.2 10.5 C58 8.4 80 8.4 87.8 10.5 C86.5 17 85.2 25 84.8 32.6 C75 34.4 63 34.4 53.2 32.6 Z"
            fill={`url(#${id}-hat-crown)`}
          />
          <ellipse cx="69" cy="10.2" rx="18.8" ry="2.6" fill="#1e293b" stroke="#475569" strokeWidth="0.8" />
          <path
            d="M52 25.6 C62 27.6 76 27.6 86 25.6 L85.6 32.8 C75 34.8 63 34.8 52.4 32.8 Z"
            fill={`url(#${id}-hat-ribbon)`}
          />
          <path
            d="M52 26 C62 28 76 28 86 26 M52.4 32.4 C63 34.4 75 34.4 85.6 32.4"
            stroke="#fde047"
            strokeWidth="0.65"
            opacity="0.72"
          />
        </g>

        {/* Crisp hat edge sheen & snow dusting */}
        <path
          d="M53.2 31.8 C52.8 24.5 51.6 17 50.3 10.8"
          stroke="#475569"
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.6"
        />
        <path
          d="M51 11.4 C54.5 9.2 60.5 9.2 64.5 10.4 C60.5 11.6 54.5 12 51 11.4 Z"
          fill="#ffffff"
          opacity="0.9"
        />
        <path
          d="M47.5 31.8 C49.5 30.8 52.5 30.8 54 32 C51.8 32.5 49.2 32.5 47.5 31.8 Z"
          fill="#f8fafc"
          opacity="0.85"
        />

        {/* Holly sprig on ribbon */}
        <g>
          <path
            d="M81.5 28.5 C82.5 25.5 84 24.5 85.5 24.8 C85.5 23 87 21.8 89 21.5 C88.5 23.5 89.2 25 90.8 25.6 C89.2 26.8 88.5 28.2 89.2 29.8 C87 29.2 85.2 29.5 83.5 30.5 Z"
            fill={`url(#${id}-holly-leaf)`}
          />
          <path
            d="M82 28.6 Q85.8 25.8 88.6 22.4"
            stroke="#bbf7d0"
            strokeWidth="0.65"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M82 29.5 C84.5 28.8 87 29.2 89.5 30.5 C88.2 31.5 88.2 32.8 89 34 C86.8 33.6 85.2 34 84 35.2 C83.2 33.5 82 32.8 80.5 32.8 C81.5 31.5 81.8 30.5 82 29.5 Z"
            fill="#15803d"
          />
          <path
            d="M82 30.2 Q85.2 31.2 88.2 32.6"
            stroke="#86efac"
            strokeWidth="0.55"
            strokeLinecap="round"
            opacity="0.6"
          />
          <circle cx="81.5" cy="29.2" r="2" fill={`url(#${id}-berry)`} />
          <circle cx="80.9" cy="28.5" r="0.65" fill="#ffffff" opacity="0.9" />
          <circle cx="84.3" cy="28.3" r="1.85" fill={`url(#${id}-berry)`} />
          <circle cx="83.7" cy="27.7" r="0.6" fill="#ffffff" opacity="0.9" />
          <circle cx="83.2" cy="31" r="1.9" fill={`url(#${id}-berry)`} />
          <circle cx="82.6" cy="30.4" r="0.6" fill="#ffffff" opacity="0.9" />
        </g>
      </g>

      {/* Festive 4-point winter sparkles */}
      <path
        d="M21.5 41.2 L22.5 44.5 L25.8 45.5 L22.5 46.5 L21.5 49.8 L20.5 46.5 L17.2 45.5 L20.5 44.5 Z"
        fill={`url(#${id}-star-gold)`}
      />
      <path
        d="M112 30.8 L112.7 33.3 L115.2 34 L112.7 34.7 L112 37.2 L111.3 34.7 L108.8 34 L111.3 33.3 Z"
        fill="#e0f2fe"
        opacity="0.9"
      />
    </svg>
  );
}
