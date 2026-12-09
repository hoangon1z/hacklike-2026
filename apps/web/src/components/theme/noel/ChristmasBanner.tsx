import { ArrowRight, Zap, Wallet } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import './christmas.css';

interface ChristmasBannerProps {
  copy: { greeting: string; subtitle: string };
  animated: boolean;
}

export function ChristmasBanner({ copy, animated }: ChristmasBannerProps) {
  return (
    <section className="christmas-banner" aria-label={copy.greeting}>
      <div className="christmas-sky" aria-hidden="true">
        <picture className={animated ? 'christmas-flight moving' : 'christmas-flight'}>
          <source media="(prefers-reduced-motion: reduce)" srcSet="/themes/noel-2027/santa-flight-static.svg" />
          <img alt="" width="800" height="215" src={`/themes/noel-2027/santa-flight-${animated ? 'animated' : 'static'}.svg`} />
        </picture>
      </div>
      <div className="christmas-message">
        <h2>{copy.greeting.startsWith('Giáng Sinh ') ? <>Giáng Sinh <em>{copy.greeting.slice(10)}</em></> : copy.greeting}</h2>
        <p>{copy.subtitle}</p>
        <div className="christmas-actions">
          <NavLink to="/order"><Zap size={17} fill="currentColor" /> Đặt dịch vụ ngay <ArrowRight size={16} /></NavLink>
          <NavLink to="/deposit"><Wallet size={16} /> Nạp tiền vào ví</NavLink>
        </div>
      </div>
    </section>
  );
}
