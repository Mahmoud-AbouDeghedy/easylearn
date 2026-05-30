/**
 * CoursePlayerPage - where a learner actually studies a course.
 *
 * Left:  a lesson navigator that shows which lessons are completed.
 * Right: the current lesson's content, or the final quiz.
 *
 * Completing a lesson and submitting the quiz both call the Enrollment service,
 * which updates progress and publishes RabbitMQ events (so notifications appear).
 * Notice the quiz answers we send are just option indexes; the GRADING happens
 * on the server, which holds the answer key. The browser never sees it.
 */
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCourse } from '../hooks/courses';
import {
  useCompleteLesson,
  useEnrollment,
  useSubmitQuiz,
} from '../hooks/enrollments';
import { errorMessage } from '../lib/api';
import { cx } from '../lib/cx';
import {
  Alert,
  Badge,
  Button,
  Card,
  ProgressBar,
  Spinner,
} from '../components/ui';
import { IconCheck } from '../components/icons';
import { QuizResult } from '../types';
import styles from './CoursePlayerPage.module.scss';

type View = { kind: 'lesson'; index: number } | { kind: 'quiz' };

export function CoursePlayerPage() {
  const { id } = useParams<{ id: string }>();
  const { data: course, isLoading } = useCourse(id);
  const { data: enrollment } = useEnrollment(id);

  const [view, setView] = useState<View>({ kind: 'lesson', index: 0 });

  const lessons = useMemo(
    () => (course ? [...course.lessons].sort((a, b) => a.order - b.order) : []),
    [course],
  );

  if (isLoading || !course) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 240 }}>
        <Spinner size={32} />
      </div>
    );
  }

  // If the learner somehow isn't enrolled, send them to the detail page.
  if (!enrollment) {
    return (
      <Card>
        <Alert tone="info">
          You're not enrolled in this course.{' '}
          <Link to={`/courses/${course.id}`}>Go to the course page to enroll.</Link>
        </Alert>
      </Card>
    );
  }

  const completed = new Set(enrollment.completedLessonIds);

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-5)' }}>
        <Link to="/my-learning" className="text-sm">
          ← Back to my learning
        </Link>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          {course.title}
        </h1>
      </div>

      <div className={styles.layout}>
        {/* --- Sidebar --- */}
        <div className={styles.sidebar}>
          <Card className={styles.progressCard}>
            <div className={styles.progressLabel}>
              <span>Your progress</span>
              <span>{enrollment.progressPercent}%</span>
            </div>
            <ProgressBar value={enrollment.progressPercent} />
          </Card>

          <Card style={{ padding: 'var(--space-2)' }}>
            <div className={styles.lessonNav}>
              {lessons.map((lesson, idx) => {
                const lessonId = lesson.id ?? lesson._id ?? '';
                const isDone = completed.has(lessonId);
                const active = view.kind === 'lesson' && view.index === idx;
                return (
                  <button
                    key={lessonId}
                    className={cx(styles.navItem, active && styles.navItemActive)}
                    onClick={() => setView({ kind: 'lesson', index: idx })}
                  >
                    <span className={cx(styles.check, isDone && styles.checkDone)}>
                      <IconCheck width={14} height={14} />
                    </span>
                    <span className={styles.navTitle}>{lesson.title}</span>
                  </button>
                );
              })}

              {course.questions.length > 0 && (
                <button
                  className={cx(styles.navItem, view.kind === 'quiz' && styles.navItemActive)}
                  onClick={() => setView({ kind: 'quiz' })}
                >
                  <span className={cx(styles.check, enrollment.quizPassed && styles.checkDone)}>
                    <IconCheck width={14} height={14} />
                  </span>
                  <span className={styles.navTitle}>Final quiz</span>
                </button>
              )}
            </div>
          </Card>
        </div>

        {/* --- Main content --- */}
        <div>
          {view.kind === 'lesson' ? (
            <LessonView
              courseId={course.id}
              lesson={lessons[view.index]}
              index={view.index}
              total={lessons.length}
              isCompleted={completed.has(lessons[view.index]?.id ?? lessons[view.index]?._id ?? '')}
              hasNext={view.index < lessons.length - 1}
              hasQuiz={course.questions.length > 0}
              onNext={() => setView({ kind: 'lesson', index: view.index + 1 })}
              onGoToQuiz={() => setView({ kind: 'quiz' })}
            />
          ) : (
            <QuizView courseId={course.id} questions={course.questions} passing={course.passingScore} />
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
function LessonView({
  courseId,
  lesson,
  index,
  total,
  isCompleted,
  hasNext,
  hasQuiz,
  onNext,
  onGoToQuiz,
}: {
  courseId: string;
  lesson: { id?: string; _id?: string; title: string; content: string };
  index: number;
  total: number;
  isCompleted: boolean;
  hasNext: boolean;
  hasQuiz: boolean;
  onNext: () => void;
  onGoToQuiz: () => void;
}) {
  const complete = useCompleteLesson(courseId);
  const lessonId = lesson.id ?? lesson._id ?? '';

  async function markDone() {
    await complete.mutateAsync(lessonId);
    if (hasNext) onNext();
    else if (hasQuiz) onGoToQuiz();
  }

  return (
    <Card>
      <div className={styles.lessonHeader}>
        <span className={styles.lessonKicker}>
          Lesson {index + 1} of {total}
        </span>
        <h2 style={{ marginTop: 8 }}>{lesson.title}</h2>
      </div>
      <p className={styles.lessonBody}>{lesson.content}</p>

      <div className={styles.lessonFooter}>
        <div>
          {isCompleted && (
            <Badge tone="success">
              <IconCheck width={14} height={14} /> Completed
            </Badge>
          )}
        </div>
        <Button onClick={markDone} loading={complete.isPending}>
          {isCompleted ? (hasNext ? 'Next lesson' : hasQuiz ? 'Go to quiz' : 'Done') : 'Mark complete & continue'}
        </Button>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
function QuizView({
  courseId,
  questions,
  passing,
}: {
  courseId: string;
  questions: { id?: string; _id?: string; text: string; options: string[] }[];
  passing: number;
}) {
  const submit = useSubmitQuiz(courseId);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState('');

  const allAnswered = questions.every((_q, i) => answers[i] !== undefined);

  async function handleSubmit() {
    setError('');
    // Build the answers array in question order (default -1 = unanswered/wrong).
    const payload = questions.map((_q, i) => answers[i] ?? -1);
    try {
      const res = await submit.mutateAsync(payload);
      setResult(res);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (result) {
    return (
      <Card className={styles.resultCard}>
        <div className={cx(styles.resultScore, result.passed ? styles.resultPass : styles.resultFail)}>
          {result.score}%
        </div>
        <h2>{result.passed ? 'Congratulations, you passed! 🎉' : 'Almost there!'}</h2>
        <p className="muted" style={{ margin: 'var(--space-3) 0 var(--space-5)' }}>
          You answered {result.correctCount} of {result.totalQuestions} questions correctly.
          {!result.passed && ` You need ${passing}% to pass.`}
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          {!result.passed && (
            <Button
              variant="secondary"
              onClick={() => {
                setResult(null);
                setAnswers({});
              }}
            >
              Try again
            </Button>
          )}
          <Link to="/my-learning">
            <Button>Back to my learning</Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h2 style={{ marginBottom: 'var(--space-2)' }}>Final quiz</h2>
      <p className="muted" style={{ marginBottom: 'var(--space-5)' }}>
        Answer all {questions.length} questions. You need {passing}% to pass.
      </p>

      {error && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {questions.map((q, qi) => (
        <div key={q.id ?? q._id} className={styles.question}>
          <div className={styles.questionText}>
            {qi + 1}. {q.text}
          </div>
          {q.options.map((opt, oi) => (
            <label
              key={oi}
              className={cx(styles.option, answers[qi] === oi && styles.optionSelected)}
            >
              <input
                type="radio"
                name={`q-${qi}`}
                checked={answers[qi] === oi}
                onChange={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
              />
              {opt}
            </label>
          ))}
        </div>
      ))}

      <Button size="lg" onClick={handleSubmit} loading={submit.isPending} disabled={!allAnswered}>
        {allAnswered ? 'Submit quiz' : 'Answer all questions to submit'}
      </Button>
    </Card>
  );
}
