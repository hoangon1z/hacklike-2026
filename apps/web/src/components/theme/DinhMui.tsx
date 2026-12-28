import { useEffect, useRef } from 'react';
import { useSiteTheme } from '../../theme/SiteThemeContext';
import './dinh-mui.css';

const frames = ['Vay-chan', 'Bieu-cam', 'Nhay'].flatMap(action =>
  Array.from({ length: 9 }, (_, i) => `/dinh-mui/De-${action}-0${i+1}.svg`));

export function Goat() {
  const ref = useRef<HTMLImageElement>(null);
  const { effectiveAnimation } = useSiteTheme();
  useEffect(() => {
    const img = ref.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    let visible = false;
    let index = 0;
    const cache: HTMLImageElement[] = [];
    function advance() {
      const next = (index + 1) % frames.length;
      const frame = cache[next] ??= new Image();
      if (!frame.src) frame.src = frames[next];
      const loaded = frame.complete && frame.naturalWidth > 0;
      if (loaded) {
        img.src = frame.src;
        index = next;
        const preload = (next + 1) % frames.length;
        if (!cache[preload]) {
          cache[preload] = new Image();
          cache[preload].src = frames[preload];
        }
      }
      timer = window.setTimeout(advance, loaded && index % 9 === 8
        ? (effectiveAnimation === 'light' ? 4500 : 1800) : 105);
    }
    function sync() {
      clearTimeout(timer);
      if (visible && !motion.matches && !document.hidden && effectiveAnimation !== 'off')
        timer = window.setTimeout(advance, 350);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(img);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [effectiveAnimation]);
  return <img ref={ref} className="dm-goat" src={frames[0]} alt="" width="560" height="560"/>;
}

function Burst({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <g className="dm-burst">
      {Array.from({length: 36}, (_, i) =>
        <g key={i} transform={`rotate(${i*10})`}>
          <path d={i%2 ? 'M0 24v22' : 'M0 36v36'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <circle cy={i%2 ? 54 : 82} r="2.6" fill="currentColor"/>
        </g>)}
    </g>
  </g>;
}

export function DinhMui() {
  const { effectiveAnimation } = useSiteTheme();
  return <div className="dm-scene" data-motion={effectiveAnimation} role="img" aria-label="Dê Đinh Mùi đón xuân bên đèn lồng và pháo hoa">
    <div className="dm-moon"/>
    <svg viewBox="0 0 600 480" aria-hidden="true">
      <Burst x={107} y={189}/><Burst x={486} y={113}/><Burst x={508} y={284}/>
      {[64,139,550].map((x,i)=>
        <g transform={`translate(${x} ${[84,36,65][i]}) scale(${i === 1 ? 0.68 : 1})`} key={x} stroke="#ffcf69" fill="#d62825" strokeWidth="2">
          <path className="dm-cord" d="M0 -120V66" /><ellipse rx="32" ry="27"/><ellipse rx="19" ry="27"/><path d="M0 -27V27M-14 -28H14M-14 28H14M0 44V73" strokeWidth="5"/>
        </g>)}
      {[false,true].map(right=><g key={String(right)} transform={right?'translate(600 32) scale(-1 1)':''}>
        <path d="M12 375H216M46 389H161M89 402H233M40 362a26 26 0 0 1 46-15 41 41 0 0 1 81-4 24 24 0 0 1 43 19H40Z" fill="none" stroke="#ffdb8b" strokeWidth="3" strokeLinecap="round"/>
      </g>)}
    </svg>
    <Goat/>
  </div>;
}
