/**
 * ProtectedRoute - gate a route behind login (and optionally a role).
 *
 *   <ProtectedRoute roles={['admin']}><AdminPage/></ProtectedRoute>
 *
 * This is FRONTEND convenience only. The real enforcement is on the server
 * (guards in each service). A determined user can edit the frontend, so the API
 * must never trust it - it doesn't.
 */
import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { UserRole } from '../types';
import { Spinner } from './ui';

export function ProtectedRoute({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <Spinner size={32} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
