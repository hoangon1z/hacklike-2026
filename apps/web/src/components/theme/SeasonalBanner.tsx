import { useEffect, useRef } from 'react';
import { ChristmasBanner } from './noel/ChristmasBanner';
import { NavLink } from 'react-router-dom';
import { ArrowUpRight, Wallet } from 'lucide-react';
import { useSiteTheme } from '../../theme/SiteThemeContext';
import { Goat } from './DinhMui';

function TetVideo({ animated }: { animated: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    function sync() {
      if (animated && visible && !motion.matches && !document.hidden) {
        void video.play().catch(() => { /* Keep the still frame if autoplay is blocked. */ });
      } else {
        video.pause();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [animated]);
  return <video ref={ref} className="dm-video" src="/dinh-mui/banner.mp4"
    muted loop playsInline preload="auto" aria-hidden="true" disablePictureInPicture />;
}

export function SeasonalDashboardBanner() {
  const { effectivePreset, effectiveAnimation, copy, ready, serverConfig } = useSiteTheme();
  if (!ready || effectivePreset === 'default') return null;

  if (effectivePreset === 'noel') return <ChristmasBanner copy={copy} animated={effectiveAnimation !== 'off'} />;
  const badge = serverConfig.badgeText || (serverConfig.year === 2027 ? 'Tết Đinh Mùi 2027' : copy.badge);
  const greeting = serverConfig.greeting || 'Chúc mừng năm mới';
  return (
    <section className="dm-banner">
      <TetVideo animated={effectiveAnimation !== 'off'} />
      <div className="dm-copy">
        <span className="dm-tag">{greeting.toLowerCase().includes(badge.toLowerCase()) ? 'Xuân Đại Việt' : badge}</span>
        <h2>{greeting}</h2>
        <p>Xuân an khang, vạn sự như ý.</p>
        <div className="dm-links">
          <NavLink to="/order">Đặt dịch vụ ngay <ArrowUpRight size={16}/></NavLink>
          <NavLink to="/deposit"><Wallet size={16}/> Nạp tiền vào ví</NavLink>
        </div>
      </div>
      <div className="dm-scene" aria-hidden="true"><Goat/></div>
    </section>
  );
}
