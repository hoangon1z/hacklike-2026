import { ChristmasBanner } from './noel/ChristmasBanner';
import { NavLink } from 'react-router-dom';
import { ArrowUpRight, Wallet } from 'lucide-react';
import { useSiteTheme } from '../../theme/SiteThemeContext';
import {
  TetBlossom3D,
  TetEnvelopeAndCoins3D,
  TetLantern3D,
} from './SeasonalVectors';

const HERO_STARS = [
  { top: '14%', left: '12%', size: 4, delay: '0s' },
  { top: '22%', left: '28%', size: 3, delay: '0.7s' },
  { top: '11%', left: '46%', size: 4.5, delay: '1.3s' },
  { top: '26%', left: '54%', size: 3, delay: '0.4s' },
  { top: '16%', left: '66%', size: 4, delay: '1.8s' },
  { top: '12%', left: '82%', size: 3.5, delay: '0.9s' },
  { top: '28%', left: '91%', size: 3, delay: '1.5s' },
  { top: '40%', left: '41%', size: 2.5, delay: '2.1s' },
];

export function SeasonalDashboardBanner() {
  const { effectivePreset, effectiveAnimation, copy, ready } = useSiteTheme();
  if (!ready || effectivePreset === 'default') return null;

  if (effectivePreset === 'noel') return <ChristmasBanner copy={copy} animated={effectiveAnimation !== 'off'} />;
  const showAnimatedSky = effectiveAnimation !== 'off';

  return (
    <section
      className={`hl-seasonal-showcase is-${effectivePreset}`}
      aria-label={copy.greeting}
    >
      <div className="hl-showcase-sky" aria-hidden="true">
        {HERO_STARS.map((star, i) => (
          <span
            key={i}
            className={`hl-sky-star ${showAnimatedSky ? 'is-twinkling' : ''}`}
            style={{
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
            }}
          />
        ))}
        <TetLantern3D size={64} className="hl-sky-lantern l1" />
        <TetLantern3D size={52} className="hl-sky-lantern l2" />
        <TetBlossom3D size={66} variant="dao" className="hl-sky-blossom" />
      </div>

      {/* Left Column: Clean Greeting & Quick Actions (No pill clutter) */}
      <div className="hl-showcase-left">
        <h2>{copy.greeting}</h2>
        <p>{copy.subtitle}</p>

        <div className="hl-showcase-actions">
          <NavLink to="/order" className="hl-showcase-btn-primary">
            <span>Đặt dịch vụ ngay</span>
            <ArrowUpRight size={16} />
          </NavLink>
          <NavLink to="/deposit" className="hl-showcase-btn-ghost">
            <Wallet size={15} />
            <span>Nạp tiền vào ví</span>
          </NavLink>
        </div>
      </div>

      {/* Right Column: Illuminated 3D Vector Diorama */}
      <div className="hl-showcase-right" aria-hidden="true">
        <div className={`hl-vector-diorama is-${effectivePreset}`}>
          <div className="hl-diorama-aura is-tet" />
          <TetLantern3D size={68} className="hl-diorama-bell" />
          <div className="hl-diorama-actors">
            <TetBlossom3D size={92} variant="dao" className="hl-diorama-left" />
            <TetEnvelopeAndCoins3D size={118} className="hl-diorama-center" />
            <TetBlossom3D size={92} variant="mai" className="hl-diorama-right" />
          </div>
          <div className="hl-diorama-snowbank is-tet" />
        </div>
      </div>
    </section>
  );
}
