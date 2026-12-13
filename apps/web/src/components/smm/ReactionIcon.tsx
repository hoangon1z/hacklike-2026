import { useId } from 'react';
import type { ReactionCode } from '../../serviceReactions';

type Face = Exclude<ReactionCode, 'telegram-positive' | 'telegram-negative'>;

const heart = 'M32 51C27 47 10 36 10 25A11.5 11.5 0 0 1 32 20A11.5 11.5 0 0 1 54 25C54 36 37 47 32 51Z';
const ink = '#402a30';

export function ReactionIcon({ code, size = 46 }: { code: Face; size?: number }) {
  const id = useId();
  const colors = code === 'like' ? ['#29baff', '#0866ff']
    : code === 'love' ? ['#ff7188', '#ed143f']
    : code === 'angry' ? ['#f33328', '#ffdc56']
    : ['#ffdf66', '#ffab21'];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{display:'block'}}>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={colors[0]} />
          <stop offset="1" stopColor={colors[1]} />
        </linearGradient>
        <radialGradient id={id + 'red'} cx=".3" cy=".2" r=".82">
          <stop stopColor="#ff798a" /><stop offset=".57" stopColor="#ff3559" /><stop offset="1" stopColor="#cb1036" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#${id})`} />
      {code === 'like' && <g fill="white">
        <rect x="12" y="29" width="8" height="22" rx="2" />
        <path d="M22 30c3-4 9-9 9-16 0-5 6-5 8 1 1 4 0 7-1 11h10c6 0 7 6 3 8 3 2 2 6-1 7 2 3 0 6-2 6 0 4-3 5-6 5H31l-9-3Z" />
      </g>}
      {code === 'love' && <path d={heart} fill="white" />}
      {code === 'care' && <g fill={ink}>
        <path d="M10 18q4-9 12-7M42 11q7-2 12 7" fill="none" stroke="#ad641e" strokeWidth="2.6" strokeLinecap="round" />
        {[19,45].map(x => <g key={x}><ellipse cx={x} cy="23" rx="4.2" ry="5.6" /><circle cx={x+1} cy="21" r="1.5" fill="white" /></g>)}
        <path d="M26 26q6 4 12 0-6 10-12 0" />
        <path d={heart} transform="translate(1 20) scale(.8) rotate(-13 32 32)" fill={`url(#${id}red)`} />
        <path d="M5 35Q6 49 25 49Q33 50 29 55C23 62 4 52 5 35M58 34Q55 44 39 46Q32 48 36 53C43 59 62 46 58 34" stroke="#ed9218" strokeWidth="1.4" fill="#ffdb58" />
      </g>}
      {code === 'haha' && <g>
        <path d="M12 16l11 6-11 4m40-10-11 6 11 4" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M9 34Q32 29 55 34C53 65 11 65 9 34" fill={ink} />
        <path d="M17 50Q32 39 47 50Q32 64 17 50" fill="#ff667a" />
      </g>}
      {code === 'wow' && <g fill={ink}>
        <path d="M12 14q4-7 11-5m18 0q7-2 11 5" stroke="#99531b" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="19" cy="24" rx="4.6" ry="6.4" /><ellipse cx="45" cy="24" rx="4.6" ry="6.4" />
        <ellipse cx="32" cy="45" rx="9" ry="12" />
      </g>}
      {(code === 'sad' || code === 'angry') && <g fill={ink}>
        <path d={code === 'sad' ? 'M9 21Q18 21 23 13M41 13Q46 21 55 21' : 'M8 23L26 31M38 31L56 23'}
          fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        <circle cx="18" cy="32" r="4.5" /><circle cx="46" cy="32" r="4.5" />
        <path d="M21 52Q32 37 43 52Q32 48 21 52" />
        {code === 'sad' && <><path d="M14 38Q1 56 14 59Q27 56 14 38" fill="#379fff" /><ellipse cx="11.5" cy="52" rx="1.5" ry="3" fill="#aff0ff" /></>}
      </g>}
    </svg>
  );
}
