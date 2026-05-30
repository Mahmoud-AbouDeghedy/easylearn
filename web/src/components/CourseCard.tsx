import { Link } from 'react-router-dom';
import { Badge, Card } from './ui';
import { CourseSummary } from '../types';
import styles from './CourseCard.module.scss';

const levelTone: Record<string, 'success' | 'warning' | 'danger'> = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'danger',
};

export function CourseCard({ course, to }: { course: CourseSummary; to?: string }) {
  return (
    <Link to={to ?? `/courses/${course.id}`} className={styles.link}>
      <Card hover className={styles.card}>
        <div className={styles.top}>
          <Badge tone="primary">{course.category}</Badge>
          {course.status === 'draft' ? (
            <Badge tone="neutral">Draft</Badge>
          ) : (
            <Badge tone={levelTone[course.level] ?? 'neutral'}>{course.level}</Badge>
          )}
        </div>
        <div className={styles.title}>{course.title}</div>
        <div className={styles.desc}>{course.description}</div>
        <div className={styles.meta}>
          <span>By {course.authorName}</span>
          <span className={styles.dot} />
          <span>{course.lessonCount} lessons</span>
          <span className={styles.dot} />
          <span>{course.questionCount} quiz Qs</span>
        </div>
      </Card>
    </Link>
  );
}
