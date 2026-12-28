import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, X, Home, BadgePercent, User, CreditCard, Bell, Headphones } from 'lucide-react';
import './christmas-sidebar.css';
import './tet-sidebar.css';
import { Goat } from '../theme/DinhMui';
import { NoelTreeDetailed3D } from '../theme/noel/NoelTreeAndFoliageVectors';
import type { SessionUser } from '../../api';
import { PlatformIcon } from '../../PlatformIcon';
import { useSiteTheme } from '../../theme/SiteThemeContext';
import { TetLantern3D } from '../theme/SeasonalVectors';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  serviceMenu?: Array<{ platform: string; groups: string[] }>;
  user?: Pick<SessionUser, 'displayName' | 'email' | 'status'> | null;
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
  const tet = ready && effectivePreset === 'tet';
  const animateSky = effectiveAnimation !== 'off';
  const christmas = ready && effectivePreset === 'noel';
  return <>
    <aside data-motion={effectiveAnimation} className={`smm-dark-sidebar ${tet ? "tet-menu" : ""} ${open ? 'open' : ''}`}>
      {christmas && (
        <div className="hl-sidebar-sky is-noel" aria-hidden="true">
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
          <NoelTreeDetailed3D detailedBranches size={180} className="sidebar-christmas-tree" />
        </div>
      )}
      <div className="smm-sidebar-brand">
        {christmas && <div className="noel-sidebar-trim" aria-hidden="true" />}
        <NavLink to="/dashboard" className="smm-brand-link" onClick={onClose}>
          {tet && <TetLantern3D size={43} className="tet-lamp" />}
          <span className="smm-brand-text">HACKLIKE43</span>
          {tet && <TetLantern3D size={43} className="tet-lamp" />}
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
            <button type="button" className={`smm-nav-parent-btn ${isExpanded ? 'expanded' : ''} ${(christmas || tet) && serviceRoute && activePlatform === item.platform ? 'active' : ''}`} aria-expanded={isExpanded} onClick={() => toggle(key)}>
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
        {tet && <div className="tet-landscape" aria-hidden="true">
          <svg viewBox="0 0 260 122">
            <circle cx="160" cy="66" r="42" fill="#ffcd70"/>
            <path fill="#b73924" d="M0 87Q30 45 75 78T138 82Q170 52 207 70L260 30V122H0Z"/>
            <path fill="#60091c" stroke="#ed9955" d="M-1 100Q52 68 96 92T188 91Q216 70 262 62V124H-1Z"/>
            <g fill="#450b1c" stroke="#ffc867" strokeWidth="1" transform="translate(202 83)">
              <path d="M-23 8V-10H23V8H17V-6H9V8H4V-6H-4V8H-9V-6H-17V8ZM-31 12H31L25 8H-25Z"/>
              <path d="M-36 -22Q-31 -12 -12 -22H12Q31 -12 36 -22Q31 -9 18 -10H-18Q-31 -9 -36 -22ZM-17 -22V-31H17V-22ZM-25 -38Q-21 -30 0 -43Q21 -30 25 -38Q22 -29 14 -30H-14Q-22 -29 -25 -38Z"/>
            </g>
            <path fill="#390817" d="M0 107Q70 92 120 104T260 84V122H0Z"/>
            <path fill="none" stroke="#e99a53" strokeLinecap="round" d="M151 107h57m-30 5h51m-60 4h24M14 91h34m-21 5h35"/>
            <path fill="none" stroke="#daa052" strokeWidth="2" d="M-4 83Q19 25 95 23M19 53L32 15M51 34L74 51M56 14L70 26"/>
            {[[14,59,9],[25,37,7],[32,16,10],[48,34,12],[57,13,6],[73,49,8],[80,25,9],[96,21,5]].map(([x,y,r])=>
              <g key={x} transform={`translate(${x} ${y}) rotate(${x}) scale(${r/10})`}>
                {[0,72,144,216,288].map(angle=><ellipse key={angle} cy="-5" rx="4.5" ry="5.5" fill="#ffda66" transform={`rotate(${angle})`}/>)}
                <circle r="3" fill="#dc591c"/>
              </g>)}
          </svg>
          <Goat/>
        </div>}
      </nav>
    </aside>
    {open && <div className="smm-sidebar-backdrop" onClick={onClose} />}
  </>;
}
