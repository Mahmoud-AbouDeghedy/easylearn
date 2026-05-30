/**
 * AdminUsersPage - admin-only list of all users.
 *
 * The route is guarded on the frontend (ProtectedRoute roles={['admin']}) AND on
 * the server (the /users endpoint requires the admin role). Two layers, but only
 * the server one is a real security boundary.
 */
import { useUsers } from '../hooks/users';
import { Badge, Card, Spinner } from '../components/ui';
import { initialsOf, timeAgo } from '../lib/format';
import styles from './pages.module.scss';

const roleTone: Record<string, 'primary' | 'success' | 'warning'> = {
  admin: 'warning',
  author: 'primary',
  learner: 'success',
};

export function AdminUsersPage() {
  const { data: users, isLoading } = useUsers();

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Users</h1>
          <p className={styles.pageSubtitle}>Everyone registered on the platform.</p>
        </div>
      </div>

      {isLoading ? (
        <div className={styles.center}>
          <Spinner size={32} />
        </div>
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="row">
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: 'var(--color-primary)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        {initialsOf(u.name)}
                      </span>
                      {u.name}
                    </div>
                  </td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <Badge tone={roleTone[u.role] ?? 'neutral'}>{u.role}</Badge>
                  </td>
                  <td className="muted">{timeAgo(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
