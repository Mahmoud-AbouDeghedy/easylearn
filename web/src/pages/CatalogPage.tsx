/**
 * CatalogPage - browse all published courses with a simple text + category filter.
 * The filtering happens client-side over the already-fetched list, which is fine
 * for this size; for a huge catalog you would paginate/search on the server.
 */
import { useMemo, useState } from 'react';
import { useCourses } from '../hooks/courses';
import { CourseCard } from '../components/CourseCard';
import { Badge, EmptyState, Spinner } from '../components/ui';
import { cx } from '../lib/cx';
import styles from './pages.module.scss';

export function CatalogPage() {
  const { data: courses, isLoading } = useCourses(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');

  // Only show published courses in the public catalog.
  const published = useMemo(
    () => (courses ?? []).filter((c) => c.status === 'published'),
    [courses],
  );

  const categories = useMemo(() => {
    const set = new Set(published.map((c) => c.category));
    return ['All', ...Array.from(set)];
  }, [published]);

  const filtered = published.filter((c) => {
    const matchesCategory = category === 'All' || c.category === category;
    const matchesSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Browse courses</h1>
          <p className={styles.pageSubtitle}>Find something new to learn.</p>
        </div>
      </div>

      <div className={styles.toolbar}>
        <input
          className={styles.searchInput}
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <span className={cx()}>
              <Badge tone={cat === category ? 'primary' : 'neutral'}>{cat}</Badge>
            </span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className={styles.center}>
          <Spinner size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No courses found" message="Try a different search or category." />
      ) : (
        <div className={styles.grid}>
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
