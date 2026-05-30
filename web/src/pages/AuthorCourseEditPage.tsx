/**
 * AuthorCourseEditPage - the course builder. Three tabs:
 *   1. Lessons - add/remove lessons
 *   2. Quiz    - edit the question list and mark correct answers
 *   3. Settings - edit title/description/pass mark; publish; delete
 *
 * Only the course owner (or an admin) can reach the data here - the server
 * enforces it on every call, returning 403 otherwise.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  useAddLesson,
  useCourse,
  useDeleteCourse,
  useDeleteLesson,
  usePublishCourse,
  useSetQuiz,
  useUpdateCourse,
} from '../hooks/courses';
import { errorMessage } from '../lib/api';
import { cx } from '../lib/cx';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Spinner,
  TextArea,
  TextField,
} from '../components/ui';
import { IconPlus, IconTrash } from '../components/icons';
import { Question } from '../types';
import styles from './AuthorCourseEditPage.module.scss';

type Tab = 'lessons' | 'quiz' | 'settings';

export function AuthorCourseEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: course, isLoading } = useCourse(id);
  const [tab, setTab] = useState<Tab>('lessons');

  if (isLoading || !course) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: 240 }}>
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div>
      <Link to="/author/courses" className="text-sm">
        ← Back to my courses
      </Link>
      <div className="row" style={{ justifyContent: 'space-between', margin: 'var(--space-3) 0 var(--space-5)' }}>
        <div>
          <h1 className="page-title">{course.title}</h1>
          <div className="row">
            <Badge tone={course.status === 'published' ? 'success' : 'neutral'}>
              {course.status}
            </Badge>
            <span className="muted text-sm">
              {course.lessons.length} lessons · {course.questions.length} quiz questions
            </span>
          </div>
        </div>
      </div>

      <div className={styles.tabs}>
        <button className={cx(styles.tab, tab === 'lessons' && styles.tabActive)} onClick={() => setTab('lessons')}>
          Lessons
        </button>
        <button className={cx(styles.tab, tab === 'quiz' && styles.tabActive)} onClick={() => setTab('quiz')}>
          Quiz
        </button>
        <button className={cx(styles.tab, tab === 'settings' && styles.tabActive)} onClick={() => setTab('settings')}>
          Settings
        </button>
      </div>

      {tab === 'lessons' && <LessonsTab courseId={course.id} lessons={course.lessons} />}
      {tab === 'quiz' && <QuizTab courseId={course.id} questions={course.questions} />}
      {tab === 'settings' && <SettingsTab course={course} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
function LessonsTab({
  courseId,
  lessons,
}: {
  courseId: string;
  lessons: { id?: string; _id?: string; title: string; content: string; order: number }[];
}) {
  const addLesson = useAddLesson(courseId);
  const deleteLesson = useDeleteLesson(courseId);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  const sorted = [...lessons].sort((a, b) => a.order - b.order);

  async function handleAdd() {
    if (title.trim().length < 3 || content.trim().length < 1) {
      setError('A lesson needs a title (3+ chars) and some content.');
      return;
    }
    setError('');
    await addLesson.mutateAsync({ title, content });
    setTitle('');
    setContent('');
  }

  return (
    <div>
      {sorted.length === 0 ? (
        <Card style={{ marginBottom: 'var(--space-5)' }}>
          <EmptyState title="No lessons yet" message="Add your first lesson below." />
        </Card>
      ) : (
        sorted.map((lesson, idx) => (
          <div key={lesson.id ?? lesson._id} className={styles.lessonRow}>
            <span className={styles.lessonNum}>{idx + 1}</span>
            <div className={styles.lessonInfo}>
              <div className={styles.lessonTitle}>{lesson.title}</div>
              <div className={styles.lessonBody}>{lesson.content}</div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => deleteLesson.mutate(lesson.id ?? lesson._id ?? '')}
              title="Delete lesson"
            >
              <IconTrash width={16} height={16} />
            </Button>
          </div>
        ))
      )}

      <Card style={{ marginTop: 'var(--space-4)' }}>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Add a lesson</h3>
        <div className="stack">
          {error && <Alert tone="error">{error}</Alert>}
          <TextField
            label="Lesson title"
            placeholder="e.g. How the web works"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextArea
            label="Lesson content"
            placeholder="Write the lesson text here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div>
            <Button onClick={handleAdd} loading={addLesson.isPending}>
              <IconPlus width={18} height={18} /> Add lesson
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
function QuizTab({ courseId, questions }: { courseId: string; questions: Question[] }) {
  const setQuiz = useSetQuiz(courseId);
  const [draft, setDraft] = useState<Question[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  // Initialise the editable draft from the saved questions.
  useEffect(() => {
    setDraft(
      questions.map((q) => ({
        text: q.text,
        options: [...q.options],
        correctIndex: q.correctIndex ?? 0,
      })),
    );
  }, [questions]);

  function addQuestion() {
    setDraft((d) => [...d, { text: '', options: ['', ''], correctIndex: 0 }]);
  }
  function removeQuestion(qi: number) {
    setDraft((d) => d.filter((_q, i) => i !== qi));
  }
  function updateQuestion(qi: number, patch: Partial<Question>) {
    setDraft((d) => d.map((q, i) => (i === qi ? { ...q, ...patch } : q)));
  }
  function updateOption(qi: number, oi: number, value: string) {
    setDraft((d) =>
      d.map((q, i) =>
        i === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? value : o)) } : q,
      ),
    );
  }
  function addOption(qi: number) {
    setDraft((d) => d.map((q, i) => (i === qi ? { ...q, options: [...q.options, ''] } : q)));
  }

  async function save() {
    setError('');
    setSaved(false);
    // Validate before sending - mirrors the server's rules for a nice UX.
    for (const q of draft) {
      if (q.text.trim().length < 3) return setError('Each question needs text (3+ chars).');
      if (q.options.length < 2) return setError('Each question needs at least 2 options.');
      if (q.options.some((o) => o.trim() === '')) return setError('Options cannot be empty.');
      if ((q.correctIndex ?? 0) >= q.options.length) return setError('Pick a valid correct answer.');
    }
    if (draft.length === 0) return setError('Add at least one question.');

    try {
      await setQuiz.mutateAsync(
        draft.map((q) => ({ text: q.text, options: q.options, correctIndex: q.correctIndex ?? 0 })),
      );
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div>
      <p className="muted" style={{ marginBottom: 'var(--space-4)' }}>
        Build the final quiz. Mark the correct answer for each question with the radio button.
      </p>

      {error && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {saved && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <Alert tone="success">Quiz saved.</Alert>
        </div>
      )}

      {draft.map((q, qi) => (
        <div key={qi} className={styles.questionEditor}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
            <strong>Question {qi + 1}</strong>
            <Button variant="ghost" size="sm" onClick={() => removeQuestion(qi)}>
              <IconTrash width={16} height={16} />
            </Button>
          </div>
          <TextField
            placeholder="Question text"
            value={q.text}
            onChange={(e) => updateQuestion(qi, { text: e.target.value })}
          />
          <div style={{ marginTop: 'var(--space-3)' }}>
            {q.options.map((opt, oi) => (
              <div key={oi} className={styles.optionRow}>
                <input
                  type="text"
                  placeholder={`Option ${oi + 1}`}
                  value={opt}
                  onChange={(e) => updateOption(qi, oi, e.target.value)}
                />
                <label className={styles.correctLabel}>
                  <input
                    type="radio"
                    name={`correct-${qi}`}
                    checked={q.correctIndex === oi}
                    onChange={() => updateQuestion(qi, { correctIndex: oi })}
                  />
                  correct
                </label>
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => addOption(qi)}>
              <IconPlus width={14} height={14} /> Add option
            </Button>
          </div>
        </div>
      ))}

      <div className="row">
        <Button variant="secondary" onClick={addQuestion}>
          <IconPlus width={18} height={18} /> Add question
        </Button>
        <Button onClick={save} loading={setQuiz.isPending}>
          Save quiz
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
function SettingsTab({
  course,
}: {
  course: {
    id: string;
    title: string;
    description: string;
    status: string;
    passingScore: number;
    lessons: unknown[];
  };
}) {
  const update = useUpdateCourse(course.id);
  const publish = usePublishCourse(course.id);
  const deleteCourse = useDeleteCourse();
  const navigate = useNavigate();

  const [title, setTitle] = useState(course.title);
  const [description, setDescription] = useState(course.description);
  const [passingScore, setPassingScore] = useState(course.passingScore);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save() {
    setError('');
    setSaved(false);
    try {
      await update.mutateAsync({ title, description, passingScore });
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handlePublish() {
    setError('');
    try {
      await publish.mutateAsync();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this course permanently? This cannot be undone.')) return;
    await deleteCourse.mutateAsync(course.id);
    navigate('/author/courses');
  }

  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      {course.status === 'draft' && (
        <div className={styles.publishBar}>
          <div>
            <strong>This course is a draft.</strong>
            <div className="text-sm muted">
              Publish it to make it visible to learners. You need at least one lesson.
            </div>
          </div>
          <Button onClick={handlePublish} loading={publish.isPending} disabled={course.lessons.length === 0}>
            Publish course
          </Button>
        </div>
      )}

      {error && <Alert tone="error">{error}</Alert>}
      {saved && <Alert tone="success">Changes saved.</Alert>}

      <Card>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>Course details</h3>
        <div className="stack">
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextArea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <TextField
            label="Passing score (%)"
            type="number"
            min={0}
            max={100}
            value={passingScore}
            onChange={(e) => setPassingScore(Number(e.target.value))}
          />
          <div>
            <Button onClick={save} loading={update.isPending}>
              Save changes
            </Button>
          </div>
        </div>
      </Card>

      <Card style={{ borderColor: 'var(--color-danger-light)' }}>
        <h3 style={{ marginBottom: 'var(--space-2)' }}>Danger zone</h3>
        <p className="muted text-sm" style={{ marginBottom: 'var(--space-4)' }}>
          Deleting a course removes it and all its lessons and quiz permanently.
        </p>
        <Button variant="danger" onClick={handleDelete} loading={deleteCourse.isPending}>
          <IconTrash width={16} height={16} /> Delete course
        </Button>
      </Card>
    </div>
  );
}
