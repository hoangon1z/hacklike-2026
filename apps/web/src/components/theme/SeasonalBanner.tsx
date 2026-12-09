import { NavLink } from 'react-router-dom';
import { ArrowUpRight, Wallet } from 'lucide-react';
import { useSiteTheme } from '../../theme/SiteThemeContext';
import {
  NoelBauble3D,
  NoelBell3D,
  NoelLamp3D,
  NoelLedGarland3D,
  NoelPineFoliage3D,
  NoelPinecone3D,
  NoelSnowman3D,
  NoelTreeDetailed3D,
  Reindeer3D,
  SantaSleighVector,
  SnowDriftCap,
  Snowflake3D,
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

  const isNoel = effectivePreset === 'noel';
  const showAnimatedSky = effectiveAnimation !== 'off';

  return (
    <section
      className={`hl-seasonal-showcase is-${effectivePreset}`}
      aria-label={copy.greeting}
    >
      {isNoel && <SnowDriftCap className="hl-box-snowcap-top" />}

      {isNoel && (
        <div className="hl-hero-noel-frame" aria-hidden="true">
          <div className="hl-hero-garland-bar">
            <NoelLedGarland3D width={360} className="hl-hero-garland-svg" />
            <NoelLedGarland3D width={360} className="hl-hero-garland-svg" />
          </div>
          <NoelBauble3D size={40} variant="red" className="hl-hero-bauble b-red" />
          <NoelBauble3D size={44} variant="gold" className="hl-hero-bauble b-gold" />
          <NoelBauble3D size={38} variant="blue" className="hl-hero-bauble b-blue" />
          <NoelLamp3D size={48} className="hl-hero-lamp tl" />
          <NoelLamp3D size={50} className="hl-hero-lamp tr" />
          <NoelPineFoliage3D size={84} className="hl-hero-foliage tl" />
          <NoelPinecone3D size={34} className="hl-hero-pinecone tl" />
          <NoelPineFoliage3D size={84} flip className="hl-hero-foliage tr" />
          <NoelPinecone3D size={34} className="hl-hero-pinecone tr" />
          <NoelPineFoliage3D size={68} className="hl-hero-foliage bl" />
          <NoelPinecone3D size={30} className="hl-hero-pinecone bl" />
          <NoelPineFoliage3D size={68} flip className="hl-hero-foliage br" />
          <NoelPinecone3D size={30} className="hl-hero-pinecone br" />
        </div>
      )}

      {/* Starry Night Sky + Flying Santa Sleigh / Tet Lanterns */}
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
        {isNoel ? (
          <>
            <div className={`hl-sleigh-track ${showAnimatedSky ? 'is-flying' : ''}`}>
              <SantaSleighVector width={205} />
            </div>
            <Snowflake3D size={32} className="hl-sky-flake f1" />
            <Snowflake3D size={22} className="hl-sky-flake f2" />
            <Snowflake3D size={26} className="hl-sky-flake f3" />
          </>
        ) : (
          <>
            <TetLantern3D size={64} className="hl-sky-lantern l1" />
            <TetLantern3D size={52} className="hl-sky-lantern l2" />
            <TetBlossom3D size={66} variant="dao" className="hl-sky-blossom" />
          </>
        )}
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
          {isNoel ? (
            <>
              <div className="hl-diorama-aura" />
              <Snowflake3D size={34} className="hl-diorama-flake d1" />
              <Snowflake3D size={24} className="hl-diorama-flake d2" />
              <NoelBell3D size={54} className="hl-diorama-bell" />
              <div className="hl-diorama-actors">
                <NoelLamp3D size={44} className="hl-diorama-lamp" />
                <Reindeer3D size={82} className="hl-diorama-left" />
                <NoelTreeDetailed3D size={148} className="hl-diorama-center" />
                <NoelSnowman3D size={92} className="hl-diorama-right" />
                <NoelPinecone3D size={32} className="hl-diorama-pinecone" />
              </div>
              <div className="hl-diorama-snowbank" />
            </>
          ) : (
            <>
              <div className="hl-diorama-aura is-tet" />
              <TetLantern3D size={68} className="hl-diorama-bell" />
              <div className="hl-diorama-actors">
                <TetBlossom3D size={92} variant="dao" className="hl-diorama-left" />
                <TetEnvelopeAndCoins3D size={118} className="hl-diorama-center" />
                <TetBlossom3D size={92} variant="mai" className="hl-diorama-right" />
              </div>
              <div className="hl-diorama-snowbank is-tet" />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
