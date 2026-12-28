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
