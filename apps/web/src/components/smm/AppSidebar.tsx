import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, X, Home, BadgePercent, User, CreditCard, Bell, Headphones } from 'lucide-react';
import { PlatformIcon } from '../../PlatformIcon';
import { useSiteTheme } from '../../theme/SiteThemeContext';
import {
  NoelBauble3D,
  NoelLamp3D,
  NoelLedGarland3D,
  NoelPineFoliage3D,
  NoelPinecone3D,
  Snowflake3D,
  TetLantern3D,
} from '../theme/SeasonalVectors';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  serviceMenu?: Array<{ platform: string; groups: string[] }>;
  user?: { displayName: string; email: string } | null;
  onLogoutClick?: () => void;
}

const SIDEBAR_STARS = [
  { top: '7%', left: '14%', size: 3, delay: '0s' },
  { top: '11%', left: '78%', size: 2.5, delay: '0.8s' },
  { top: '16%', left: '42%', size: 2, delay: '1.4s' },
  { top: '21%', left: '86%', size: 3.5, delay: '0.4s' },
  { top: '27%', left: '22%', size: 2.2, delay: '1.9s' },
  { top: '34%', left: '68%', size: 2.8, delay: '0.6s' },
  { top: '42%', left: '12%', size: 2, delay: '1.1s' },
  { top: '49%', left: '84%', size: 3, delay: '2.2s' },
  { top: '57%', left: '34%', size: 2.4, delay: '0.3s' },
  { top: '65%', left: '75%', size: 2.2, delay: '1.5s' },
  { top: '73%', left: '18%', size: 3, delay: '0.9s' },
  { top: '81%', left: '62%', size: 2.6, delay: '1.7s' },
  { top: '87%', left: '88%', size: 2.2, delay: '0.5s' },
  { top: '91%', left: '28%', size: 3.2, delay: '1.2s' },
];

export function AppSidebar({ open, onClose, serviceMenu = [] }: SidebarProps) {
  const { ready, effectivePreset, effectiveAnimation } = useSiteTheme();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const activePlatform = params.get('platform');
  const activeGroup = params.get('group');
  const serviceRoute = ['/order', '/orders', '/schedule'].includes(location.pathname);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ general: true, account: true });
  const toggle = (key: string) => setExpanded(previous => ({ ...previous, [key]: !previous[key] }));
  useEffect(() => {
    if (serviceRoute && activePlatform) {
      setExpanded(previous => ({ ...previous, [`platform:${activePlatform}`]: true }));
    }
  }, [activePlatform, serviceRoute]);
  const section = (key: string, label: string) => (
    <button type="button" className="smm-nav-section-header" aria-expanded={!!expanded[key]} onClick={() => toggle(key)}>
      <span>{label}</span><ChevronDown size={14} className={`smm-section-arrow ${expanded[key] ? 'open' : ''}`} />
    </button>
  );
  const link = (to: string, label: string, Icon?: React.ComponentType<{ size?: number }>) => (
    <NavLink to={to} onClick={onClose} className={({ isActive }) => `smm-nav-item ${isActive ? 'active' : ''}`}>
      {Icon && <Icon size={16} />}
      <span>{label}</span>
    </NavLink>
  );
  const showSky = ready && effectivePreset !== 'default';
  const animateSky = showSky && effectiveAnimation !== 'off';
  return <>
    <aside className={`smm-dark-sidebar ${open ? 'open' : ''}`}>
      {showSky && (
        <div className={`hl-sidebar-sky is-${effectivePreset}`} aria-hidden="true">
          {SIDEBAR_STARS.map((star, idx) => (
            <span
              key={idx}
              className={`hl-sidebar-star ${animateSky ? 'is-twinkling' : ''}`}
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: star.delay,
              }}
            />
          ))}
          {effectivePreset === 'noel' ? (
            <>
              <NoelLedGarland3D width={256} className="hl-sidebar-garland" />
              <NoelBauble3D size={28} variant="red" className="hl-sidebar-bauble b1" />
              <NoelBauble3D size={24} variant="gold" className="hl-sidebar-bauble b2" />
              <span className="hl-sidebar-moon" />
              <Snowflake3D size={22} className="hl-sidebar-flake f1" />
              <Snowflake3D size={16} className="hl-sidebar-flake f2" />
              <NoelPineFoliage3D size={58} className="hl-sidebar-foliage" />
              <NoelPinecone3D size={28} className="hl-sidebar-pinecone" />
              <NoelLamp3D size={42} className="hl-sidebar-lamp" />
              <div className="hl-sidebar-pine-horizon">
                <svg viewBox="0 0 260 64" fill="none" preserveAspectRatio="none">
                  <path
                    d="M0 64 L0 48 L14 26 L26 48 L36 30 L48 50 L66 18 L84 49 L98 34 L112 52 L134 22 L152 50 L172 28 L188 50 L208 20 L226 48 L242 32 L260 52 L260 64 Z"
                    fill="rgba(7, 46, 38, 0.72)"
                  />
                  <path
                    d="M0 64 C42 52 85 59 132 54 C178 49 218 57 260 52 L260 64 Z"
                    fill="rgba(226, 232, 240, 0.16)"
                  />
                </svg>
              </div>
            </>
          ) : (
            <>
              <TetLantern3D size={36} className="hl-sidebar-lantern" />
            </>
          )}
        </div>
      )}
      <div className="smm-sidebar-brand">
        <NavLink to="/dashboard" className="smm-brand-link" onClick={onClose}>
          <span className="smm-brand-text">HACKLIKE43</span>
        </NavLink>
        <button type="button" className="smm-sidebar-mobile-close" onClick={onClose} aria-label="Đóng menu"><X size={18} /></button>
      </div>
      <nav className="smm-sidebar-nav">
        {section('general', 'QUẢN LÝ CHUNG')}
        {expanded.general && <div className="smm-section-subitems">
          {link('/dashboard', 'Trang Chủ', Home)}
          {link('/pricing', 'Bảng giá & Cấp bậc', BadgePercent)}
        </div>}
        {section('account', 'TÀI KHOẢN')}
        {expanded.account && <div className="smm-section-subitems">
          {link('/profile', 'Cập nhật thông tin', User)}
          {link('/deposit', 'Nạp Tiền', CreditCard)}
          {link('/notifications', 'Nhật Ký Hoạt Động', Bell)}
          {link('/support', 'Liên Hệ Hỗ Trợ', Headphones)}
        </div>}
        <div className="smm-nav-section-label">NỀN TẢNG DỊCH VỤ</div>
        {serviceMenu.map(item => {
          const key = `platform:${item.platform}`;
          const isExpanded = !!expanded[key];
          return <div className="smm-platform-group" key={item.platform}>
            <button type="button" className={`smm-nav-parent-btn ${isExpanded ? 'expanded' : ''}`} aria-expanded={isExpanded} onClick={() => toggle(key)}>
              <div className="smm-parent-left"><PlatformIcon platform={item.platform} size={17} /><b>{item.platform}</b></div>
              <ChevronDown size={14} className={`smm-parent-chevron ${isExpanded ? 'open' : ''}`} />
            </button>
            {isExpanded && <div className="smm-platform-children"><div className="smm-subgroup-items">
              {item.groups.map(group => {
                const selected = serviceRoute && activePlatform === item.platform && activeGroup === group;
                const target = `/order?${new URLSearchParams({ platform: item.platform, group }).toString()}`;
                return <NavLink key={group} to={target} onClick={onClose} className={() => `smm-leaf-link ${selected ? 'selected' : ''}`} aria-current={selected ? 'page' : undefined}>
                  <span className="smm-leaf-dot" /><span>{group}</span>
                </NavLink>;
              })}
            </div></div>}
          </div>;
        })}
      </nav>
    </aside>
    {open && <div className="smm-sidebar-backdrop" onClick={onClose} />}
  </>;
}
