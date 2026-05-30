/**
 * NotificationBell - the bell in the top bar.
 *
 * The unread COUNT is polled every 8s (see useUnreadCount) so it updates by
 * itself shortly after a RabbitMQ event creates a notification. Click to open a
 * dropdown of the latest notifications; clicking one marks it read.
 */
import { useEffect, useRef, useState } from 'react';
import {
  useMarkAllRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from '../hooks/notifications';
import { timeAgo } from '../lib/format';
import { cx } from '../lib/cx';
import { IconBell } from './icons';
import styles from './NotificationBell.module.scss';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const { data: unread } = useUnreadCount();
  const { data: notifications } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllRead();

  const count = unread?.count ?? 0;

  // Close the dropdown when clicking outside it.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        className={styles.bellBtn}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${count ? `, ${count} unread` : ''}`}
      >
        <IconBell />
        {count > 0 && <span className={styles.badge}>{count > 9 ? '9+' : count}</span>}
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.panelHead}>
            <span>Notifications</span>
            {count > 0 && (
              <button className={styles.markAll} onClick={() => markAll.mutate()}>
                Mark all read
              </button>
            )}
          </div>

          <div className={styles.list}>
            {(!notifications || notifications.length === 0) && (
              <div className={styles.emptyMsg}>You have no notifications yet.</div>
            )}
            {notifications?.slice(0, 12).map((n) => (
              <button
                key={n.id}
                className={cx(styles.item, !n.read && styles.unread)}
                onClick={() => !n.read && markRead.mutate(n.id)}
              >
                <div className={styles.itemTitle}>{n.title}</div>
                <div className={styles.itemMsg}>{n.message}</div>
                <div className={styles.itemTime}>{timeAgo(n.createdAt)}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
