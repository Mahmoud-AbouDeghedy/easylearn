/**
 * AuthorCoursesPage - an author's own courses, plus a "create course" form in a
 * simple inline panel. Drafts and published courses are clearly separated.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCourses, useCreateCourse } from '../hooks/courses';
import { errorMessage } from '../lib/api';
import { CourseCard } from '../components/CourseCard';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Spinner,
  TextArea,
  TextField,
} from '../components/ui';
import { IconPlus } from '../components/icons';
import styles from './pages.module.scss';

const schema = z.object({
  title: z.string().min(3, 'Give your course a title (3+ chars)'),
  description: z.string().min(10, 'Describe the course (10+ chars)'),
  category: z.string().optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
});
type FormValues = z.infer<typeof schema>;

export function AuthorCoursesPage() {
  const { data: courses, isLoading } = useCourses(true);
  const createCourse = useCreateCourse();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { level: 'beginner' },
  });

  async function onSubmit(values: FormValues) {
    setError('');
    try {
      const created = await createCourse.mutateAsync(values);
      reset();
      setShowForm(false);
      navigate(`/author/courses/${created.id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const drafts = (courses ?? []).filter((c) => c.status === 'draft');
  const published = (courses ?? []).filter((c) => c.status === 'published');

  return (
    <div>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>My courses</h1>
          <p className={styles.pageSubtitle}>Create, edit and publish your courses.</p>
        </div>
        <Button onClick={() => setShowForm((s) => !s)}>
          <IconPlus width={18} height={18} /> New course
        </Button>
      </div>

      {showForm && (
        <Card style={{ marginBottom: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Create a new course</h3>
          <form className="stack" onSubmit={handleSubmit(onSubmit)} noValidate>
            {error && <Alert tone="error">{error}</Alert>}
            <TextField
              label="Title"
              placeholder="e.g. Introduction to Web Development"
              error={errors.title?.message}
              {...register('title')}
            />
            <TextArea
              label="Description"
              placeholder="What will learners get out of this course?"
              error={errors.description?.message}
              {...register('description')}
            />
            <div className="row" style={{ gap: 'var(--space-4)', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <TextField
                  label="Category"
                  placeholder="e.g. Web, Design, Backend"
                  {...register('category')}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label className="text-sm" style={{ fontWeight: 600 }}>
                  Level
                </label>
                <select
                  {...register('level')}
                  style={{
                    width: '100%',
                    height: 42,
                    marginTop: 8,
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0 var(--space-3)',
                    background: 'var(--color-surface)',
                  }}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="row">
              <Button type="submit" loading={isSubmitting}>
                Create course
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <div className={styles.center}>
          <Spinner size={32} />
        </div>
      ) : !courses || courses.length === 0 ? (
        <Card>
          <EmptyState
            title="No courses yet"
            message="Create your first course to get started."
            action={<Button onClick={() => setShowForm(true)}>Create a course</Button>}
          />
        </Card>
      ) : (
        <>
          {drafts.length > 0 && (
            <>
              <h2 className={styles.sectionTitle}>Drafts ({drafts.length})</h2>
              <div className={styles.grid}>
                {drafts.map((course) => (
                  <CourseCard key={course.id} course={course} to={`/author/courses/${course.id}`} />
                ))}
              </div>
            </>
          )}

          <h2 className={styles.sectionTitle}>Published ({published.length})</h2>
          {published.length === 0 ? (
            <p className="muted">No published courses yet.</p>
          ) : (
            <div className={styles.grid}>
              {published.map((course) => (
                <CourseCard key={course.id} course={course} to={`/author/courses/${course.id}`} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
