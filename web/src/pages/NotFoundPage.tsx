import { Link } from 'react-router-dom';
import { Button } from '../components/ui';

export function NotFoundPage() {
  return (
    <div style={{ textAlign: 'center', padding: 'var(--space-10) var(--space-4)' }}>
      <div style={{ fontSize: '5rem', fontWeight: 800, color: 'var(--color-primary)' }}>404</div>
      <h2 style={{ marginBottom: 'var(--space-3)' }}>Page not found</h2>
      <p className="muted" style={{ marginBottom: 'var(--space-5)' }}>
        The page you're looking for doesn't exist.
      </p>
      <Link to="/">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
