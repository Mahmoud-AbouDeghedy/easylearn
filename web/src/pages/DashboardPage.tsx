/**
 * DashboardPage - the landing screen after login. It adapts to the user's role:
 *   - learners see their in-progress courses + quick stats
 *   - authors see their published/draft counts + a shortcut to create
 *   - admins see platform-wide numbers
 */
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useCourses } from '../hooks/courses';
import { useMyEnrollments } from '../hooks/enrollments';
import { Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../components/ui';
import { CourseCard } from '../components/CourseCard';
import styles from './pages.module.scss';

export function DashboardPage() {
  const { user } = useAuth();
  const isAuthor = user?.role === 'author' || user?.role === 'admin';

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Dashboard</h1>
          <p className={styles.pageSubtitle}>
            {isAuthor
              ? 'An overview of your courses and learner activity.'
              : 'Pick up where you left off and discover new courses.'}
          </p>
        </div>
        {isAuthor && (
          <Link to="/author/courses">
            <Button>Go to my courses</Button>
          </Link>
        )}
      </div>

      {user?.role === 'learner' && <LearnerDashboard />}
      {isAuthor && <AuthorDashboard />}
    </div>
  );
}

// ---------------------------------------------------------------------------
function LearnerDashboard() {
  const { data: enrollments, isLoading } = useMyEnrollments();
  const { data: catalog } = useCourses(false);

  if (isLoading) {
    return (
      <div className={styles.center}>
        <Spinner size={32} />
      </div>
    );
  }

  const inProgress = (enrollments ?? []).filter((e) => e.status === 'active');
  const completed = (enrollments ?? []).filter((e) => e.status === 'completed');
  const avgProgress =
    enrollments && enrollments.length
      ? Math.round(enrollments.reduce((s, e) => s + e.progressPercent, 0) / enrollments.length)
      : 0;

  return (
    <>
      <div className={styles.statRow}>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{enrollments?.length ?? 0}</span>
          <span className={styles.statLabel}>Enrolled courses</span>
        </Card>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{completed.length}</span>
          <span className={styles.statLabel}>Completed</span>
        </Card>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{avgProgress}%</span>
          <span className={styles.statLabel}>Average progress</span>
        </Card>
      </div>

      <h2 className={styles.sectionTitle}>Continue learning</h2>
      {inProgress.length === 0 ? (
        <Card>
          <EmptyState
            title="Nothing in progress yet"
            message="Browse the catalog and enroll in your first course."
            action={
              <Link to="/catalog">
                <Button>Browse courses</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className={styles.grid}>
          {inProgress.map((e) => (
            <Link key={e.id} to={`/learn/${e.courseId}`} style={{ textDecoration: 'none' }}>
              <Card hover className={styles.courseCard}>
                <div className={styles.courseTop}>
                  <span className={styles.courseTitle}>{e.courseTitle}</span>
                  {e.quizPassed && <Badge tone="success">Passed</Badge>}
                </div>
                <div className={styles.progressRow}>
                  <ProgressBar value={e.progressPercent} />
                  <span>{e.progressPercent}%</span>
                </div>
                <div className="text-sm muted">
                  {e.completedLessonIds.length} / {e.totalLessons} lessons completed
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <h2 className={styles.sectionTitle}>Recommended for you</h2>
      <div className={styles.grid}>
        {(catalog ?? [])
          .filter((c) => !enrollments?.some((e) => e.courseId === c.id))
          .slice(0, 3)
          .map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
function AuthorDashboard() {
  const { data: myCourses, isLoading } = useCourses(true);

  if (isLoading) {
    return (
      <div className={styles.center}>
        <Spinner size={32} />
      </div>
    );
  }

  const published = (myCourses ?? []).filter((c) => c.status === 'published');
  const drafts = (myCourses ?? []).filter((c) => c.status === 'draft');
  const totalLessons = (myCourses ?? []).reduce((s, c) => s + c.lessonCount, 0);

  return (
    <>
      <div className={styles.statRow}>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{myCourses?.length ?? 0}</span>
          <span className={styles.statLabel}>Total courses</span>
        </Card>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{published.length}</span>
          <span className={styles.statLabel}>Published</span>
        </Card>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{drafts.length}</span>
          <span className={styles.statLabel}>Drafts</span>
        </Card>
        <Card className={styles.stat}>
          <span className={styles.statValue}>{totalLessons}</span>
          <span className={styles.statLabel}>Lessons authored</span>
        </Card>
      </div>

      <h2 className={styles.sectionTitle}>Your latest courses</h2>
      {(!myCourses || myCourses.length === 0) ? (
        <Card>
          <EmptyState
            title="You haven't created any courses yet"
            message="Create your first course and add lessons and a quiz."
            action={
              <Link to="/author/courses">
                <Button>Create a course</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className={styles.grid}>
          {myCourses.slice(0, 6).map((course) => (
            <CourseCard key={course.id} course={course} to={`/author/courses/${course.id}`} />
          ))}
        </div>
      )}
    </>
  );
}
