import './brand-logo.css';
import { useSiteTheme } from './theme/SiteThemeContext';
import { SantaHat3D } from './components/theme/SeasonalVectors';

export function BrandLogo(){
  const { ready, effectivePreset } = useSiteTheme();
  const img = <img className="brand-logo-image" src="/optimized/logo.webp" alt="Hacklike43" width="192" height="192" decoding="async"/>;
  if (!ready || effectivePreset !== 'noel') return img;
  return (
    <span className="brand-logo-wrap">
      {img}
      <SantaHat3D size={28} className="brand-hat-badge" />
    </span>
  );
}
