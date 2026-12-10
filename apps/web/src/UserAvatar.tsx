import type { SessionUser } from './api';

export function UserAvatar({ avatar, initials }: { avatar?: SessionUser['avatar']; initials: string }) {
  return avatar
    ? <img className="personal-avatar-image" src={'/api/account/avatar/' + encodeURIComponent(avatar.version)} alt="" />
    : <span>{initials}</span>;
}
