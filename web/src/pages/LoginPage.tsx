/**
 * LoginPage - email + password sign in.
 *
 * Form handling uses react-hook-form (state + submission) and zod (validation
 * rules). The same email/password rules exist on the SERVER too - the client
 * checks are just for a nicer UX; they are not a security boundary.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../lib/api';
import { Alert, Button, Card, TextField } from '../components/ui';
import { IconCheck } from '../components/icons';
import styles from './auth.module.scss';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError('');
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  function fillDemo(email: string) {
    setValue('email', email);
    setValue('password', 'Password123!');
  }

  return (
    <div className={styles.shell}>
      <div className={styles.brandPanel}>
        <div className={styles.brandLogo}>
          <span className={styles.brandLogoMark}>E</span>
          EasyLearn
        </div>
        <h1 className={styles.brandHeadline}>Create and take courses, the simple way.</h1>
        <p className={styles.brandText}>
          A hands-on demo platform built with React, NestJS, MongoDB and RabbitMQ.
        </p>
        <ul className={styles.brandPoints}>
          <li>
            <span className={styles.tick}>
              <IconCheck width={14} height={14} />
            </span>
            Author rich courses with lessons & quizzes
          </li>
          <li>
            <span className={styles.tick}>
              <IconCheck width={14} height={14} />
            </span>
            Track your learning progress
          </li>
          <li>
            <span className={styles.tick}>
              <IconCheck width={14} height={14} />
            </span>
            Real-time notifications on activity
          </li>
        </ul>
      </div>

      <div className={styles.formPanel}>
        <Card className={styles.formCard}>
          <h2 className={styles.formTitle}>Welcome back</h2>
          <p className={styles.formSubtitle}>Sign in to continue to EasyLearn.</p>

          <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
            {serverError && <Alert tone="error">{serverError}</Alert>}
            <TextField
              label="Email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <TextField
              label="Password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" block size="lg" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <div className={styles.demoBox}>
            <strong>Demo accounts</strong> (password: Password123!)
            <div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}>
              <button className={styles.demoBtn} onClick={() => fillDemo('author@demo.io')}>
                author@demo.io
              </button>
              <button className={styles.demoBtn} onClick={() => fillDemo('learner@demo.io')}>
                learner@demo.io
              </button>
              <button className={styles.demoBtn} onClick={() => fillDemo('admin@demo.io')}>
                admin@demo.io
              </button>
            </div>
          </div>

          <p className={styles.switchLine}>
            New here? <Link to="/register">Create an account</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
