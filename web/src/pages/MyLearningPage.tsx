/**
 * MyLearningPage - the learner's list of enrolled courses with progress.
 */
import { Link } from 'react-router-dom';
import { useMyEnrollments } from '../hooks/enrollments';
import { Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../components/ui';
import styles from './pages.module.scss';

export function MyLearningPage() {
  const { data: enrollments, isLoading } = useMyEnrollments();

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>My learning</h1>
          <p className={styles.pageSubtitle}>Every course you're enrolled in.</p>
        </div>
      </div>

      {isLoading ? (
        <div className={styles.center}>
          <Spinner size={32} />
        </div>
      ) : !enrollments || enrollments.length === 0 ? (
        <Card>
          <EmptyState
            title="You're not enrolled in anything yet"
            message="Browse the catalog to get started."
            action={
              <Link to="/catalog">
                <Button>Browse courses</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className={styles.grid}>
          {enrollments.map((e) => (
            <Link key={e.id} to={`/learn/${e.courseId}`} style={{ textDecoration: 'none' }}>
              <Card hover className={styles.courseCard}>
                <div className={styles.courseTop}>
                  <span className={styles.courseTitle}>{e.courseTitle}</span>
                  {e.status === 'completed' ? (
                    <Badge tone="success">Completed</Badge>
                  ) : (
                    <Badge tone="primary">In progress</Badge>
                  )}
                </div>
                <div className={styles.progressRow}>
                  <ProgressBar value={e.progressPercent} />
                  <span>{e.progressPercent}%</span>
                </div>
                <div className="text-sm muted">
                  {e.completedLessonIds.length} / {e.totalLessons} lessons
                  {e.quizPassed && ' · Quiz passed'}
                  {e.bestScore > 0 && !e.quizPassed && ` · Best score ${e.bestScore}%`}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
