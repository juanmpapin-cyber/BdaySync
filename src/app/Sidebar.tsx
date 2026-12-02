import { NavLink } from 'react-router-dom';
import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { useSessionStore } from '../store/sessionStore';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}

const ADMIN_NAV: NavItem[] = [
  { to: '/', label: copy.nav.home, icon: 'home' },
  { to: '/personas', label: copy.nav.people, icon: 'users' },
  { to: '/equipos', label: copy.nav.teams, icon: 'teams' },
  { to: '/sorteo', label: copy.nav.draw, icon: 'shuffle' },
  { to: '/mis-cumpleanos', label: copy.nav.mine, icon: 'gift' },
  { to: '/ajustes', label: copy.nav.settings, icon: 'settings' },
];

const MEMBER_NAV: NavItem[] = [{ to: '/mis-cumpleanos', label: copy.nav.mine, icon: 'gift' }];

export function Sidebar({ open = false, onNavigate }: { open?: boolean; onNavigate?: () => void }) {
  const role = useSessionStore((s) => s.role);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const items = role === 'admin' ? ADMIN_NAV : MEMBER_NAV;

  return (
    <aside className={open ? 'sidebar is-open' : 'sidebar'}>
      <div className="sidebar-brand">
        <div className="sidebar-brand-name">
          <img className="sidebar-brand-logo" src="/icon.svg" alt="" />
          {copy.brand.name}
          <span className="accent">.</span>
        </div>
        <div className="sidebar-brand-tagline">{copy.brand.tagline}</div>
      </div>

      {user === null ? null : (
        <div className="sidebar-user">
          <span className="sidebar-user-name">{user.displayName ?? user.email}</span>
          <Button variant="ghost" onClick={() => void signOut()}>
            {copy.nav.signOut}
          </Button>
        </div>
      )}

      <nav className="sidebar-views">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => (isActive ? 'view-link is-active' : 'view-link')}
            onClick={onNavigate}
          >
            <Icon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
