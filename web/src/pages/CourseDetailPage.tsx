/**
 * CourseDetailPage - the public "course landing" page. Shows the syllabus and an
 * Enroll button. Once enrolled, it points the learner to the course player.
 */
import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { useCourse } from '../hooks/courses';
import { useEnroll, useEnrollment } from '../hooks/enrollments';
import { errorMessage } from '../lib/api';
import { Alert, Badge, Button, Card, Spinner } from '../components/ui';
import styles from './CourseDetailPage.module.scss';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: course, isLoading } = useCourse(id);
  const { data: enrollment } = useEnrollment(id);
  const enroll = useEnroll();
  const [error, setError] = useState('');

  if (isLoading || !course) {
    return (
      <div className={styles.layout}>
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <Spinner size={32} />
        </div>
      </div>
    );
  }

  async function handleEnroll() {
    setError('');
    try {
      await enroll.mutateAsync(course!.id);
      navigate(`/learn/${course!.id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div>
      <div className={styles.hero}>
        <div className={styles.heroBadges}>
          <span className={styles.heroBadge}>{course.category}</span>
          <span className={styles.heroBadge}>{course.level}</span>
        </div>
        <h1 className={styles.heroTitle}>{course.title}</h1>
        <p className={styles.heroDesc}>{course.description}</p>
        <div className={styles.heroMeta}>
          <span>👤 By {course.authorName}</span>
          <span>📚 {course.lessons.length} lessons</span>
          <span>📝 {course.questions.length} quiz questions</span>
          <span>🎯 Pass mark {course.passingScore}%</span>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <div className={styles.layout}>
        <div>
          <h2 className="page-title">What you'll learn</h2>
          <p className="page-subtitle">{course.lessons.length} lessons in this course.</p>
          <div className={styles.lessonList}>
            {[...course.lessons]
              .sort((a, b) => a.order - b.order)
              .map((lesson, idx) => (
                <div key={lesson.id ?? lesson._id} className={styles.lessonItem}>
                  <span className={styles.lessonNum}>{idx + 1}</span>
                  <span>{lesson.title}</span>
                </div>
              ))}
            {course.lessons.length === 0 && (
              <p className="muted">This course has no lessons yet.</p>
            )}
          </div>
        </div>

        <Card className={styles.sidebar}>
          {enrollment ? (
            <>
              <Badge tone="success">You're enrolled</Badge>
              <div style={{ margin: 'var(--space-3) 0' }}>
                <div className={styles.sideStat}>
                  <span className="muted">Progress</span>
                  <strong>{enrollment.progressPercent}%</strong>
                </div>
                <div className={styles.sideStat}>
                  <span className="muted">Lessons done</span>
                  <strong>
                    {enrollment.completedLessonIds.length} / {enrollment.totalLessons}
                  </strong>
                </div>
                <div className={styles.sideStat}>
                  <span className="muted">Quiz</span>
                  <strong>{enrollment.quizPassed ? 'Passed' : `${enrollment.bestScore}%`}</strong>
                </div>
              </div>
              <Button block onClick={() => navigate(`/learn/${course.id}`)}>
                Continue learning
              </Button>
            </>
          ) : (
            <>
              <h3 style={{ marginBottom: 'var(--space-2)' }}>Ready to start?</h3>
              <p className="muted text-sm" style={{ marginBottom: 'var(--space-4)' }}>
                Enroll for free and track your progress through every lesson and the final quiz.
              </p>
              <Button block size="lg" onClick={handleEnroll} loading={enroll.isPending}>
                Enroll now
              </Button>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
