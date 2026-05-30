/**
 * AppLayout - the shell every signed-in page renders inside: a role-aware
 * sidebar, a top bar with the notification bell, and the page content.
 */
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { cx } from '../lib/cx';
import { NotificationBell } from './NotificationBell';
import {
  IconCatalog,
  IconCourses,
  IconHome,
  IconLearning,
  IconLogout,
  IconUsers,
} from './icons';
import styles from './AppLayout.module.scss';

interface NavItem {
  to: string;
  label: string;
  icon: JSX.Element;
  roles?: Array<'learner' | 'author' | 'admin'>;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: <IconHome /> },
  { to: '/catalog', label: 'Browse courses', icon: <IconCatalog /> },
  { to: '/my-learning', label: 'My learning', icon: <IconLearning /> },
  { to: '/author/courses', label: 'My courses', icon: <IconCourses />, roles: ['author', 'admin'] },
  { to: '/admin/users', label: 'Users', icon: <IconUsers />, roles: ['admin'] },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.role),
  );

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>E</span>
          EasyLearn
        </div>

        <nav className={styles.nav}>
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => cx(styles.navLink, isActive && styles.active)}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.userBox}>
          <div className={styles.avatar}>{initials}</div>
          <div className={styles.userMeta}>
            <div className={styles.userName}>{user.name}</div>
            <div className={styles.userRole}>{user.role}</div>
          </div>
          <button className={styles.iconBtn} onClick={logout} title="Log out" aria-label="Log out">
            <IconLogout />
          </button>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <span className={styles.greeting}>Hi, {user.name.split(' ')[0]} 👋</span>
          <NotificationBell />
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
