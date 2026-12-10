import { BadgeCheck, Crown, Mail, ShieldCheck } from 'lucide-react';
import type { SessionUser } from '../../../api';
import { UserAvatar } from '../../../UserAvatar';
import './profile-header.css';

const artwork = '/themes/noel-2027/profile/';

export function ChristmasProfileHeader({ user, initials, role }: {
  user: SessionUser;
  initials: string;
  role: string;
}) {
  const administrator = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN';
  return (
    <div className="christmas-profile">
      <div className="christmas-profile-art" aria-hidden="true">
        <img className="profile-snowbank" src={artwork + 'snowbank.webp'} alt="" />
        <img className="profile-chalet" src={artwork + 'chalet.webp'} alt="" />
        <img className="profile-parcels" src={artwork + 'parcels.webp'} alt="" />
        <img className="profile-pine-bow" src={artwork + 'pine-bow.webp'} alt="" />
        <span className="profile-window-light" />
        <span className="profile-snowfall" />
      </div>
      <div className="christmas-profile-content">
        <div className="christmas-portrait" aria-hidden="true">
          <div className="christmas-portrait-photo"><UserAvatar avatar={user.avatar} initials={initials} /></div>
          <img className="christmas-portrait-hat" src={artwork + 'velvet-hat.webp'} alt="" />
        </div>
        <div className="christmas-identity">
          {administrator && <span className="christmas-admin-badge"><Crown aria-hidden="true" />Administrator</span>}
          <div className="christmas-name">
            <h1>{user.displayName}</h1>
            {user.status === 'ACTIVE' && <BadgeCheck role="img" aria-label="Tài khoản đã kích hoạt" />}
          </div>
          <div className="christmas-email"><Mail aria-hidden="true" /><span>{user.email}</span></div>
          <span className="christmas-role"><ShieldCheck aria-hidden="true" />{role}</span>
        </div>
      </div>
    </div>
  );
}
