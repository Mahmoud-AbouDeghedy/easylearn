/**
 * RegisterPage - create an account as a learner or an author.
 * (Admin accounts cannot be self-registered - the server forces new sign-ups to
 *  learner/author. See the auth service.)
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../lib/api';
import { cx } from '../lib/cx';
import { Alert, Button, Card, TextField } from '../components/ui';
import styles from './auth.module.scss';

const schema = z.object({
  name: z.string().min(2, 'Tell us your name'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
  role: z.enum(['learner', 'author']),
});
type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'learner' },
  });

  const role = watch('role');

  async function onSubmit(values: FormValues) {
    setServerError('');
    try {
      await registerUser(values);
      navigate('/');
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  return (
    <div className={styles.shell}>
      <div className={styles.brandPanel}>
        <div className={styles.brandLogo}>
          <span className={styles.brandLogoMark}>E</span>
          EasyLearn
        </div>
        <h1 className={styles.brandHeadline}>Start learning - or start teaching - today.</h1>
        <p className={styles.brandText}>
          Join as a learner to take courses, or as an author to publish your own.
        </p>
      </div>

      <div className={styles.formPanel}>
        <Card className={styles.formCard}>
          <h2 className={styles.formTitle}>Create your account</h2>
          <p className={styles.formSubtitle}>It takes less than a minute.</p>

          <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
            {serverError && <Alert tone="error">{serverError}</Alert>}

            <TextField
              label="Full name"
              placeholder="Jane Doe"
              autoComplete="name"
              error={errors.name?.message}
              {...register('name')}
            />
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
              placeholder="At least 8 characters"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <div>
              <div className="text-sm" style={{ fontWeight: 600, marginBottom: 8 }}>
                I want to join as
              </div>
              <div className={styles.roleRow}>
                <label className={cx(styles.roleOption, role === 'learner' && styles.roleSelected)}>
                  <input type="radio" value="learner" {...register('role')} />
                  <div className={styles.roleLabel}>Learner</div>
                  <div className={styles.roleHint}>Take courses</div>
                </label>
                <label className={cx(styles.roleOption, role === 'author' && styles.roleSelected)}>
                  <input type="radio" value="author" {...register('role')} />
                  <div className={styles.roleLabel}>Author</div>
                  <div className={styles.roleHint}>Create courses</div>
                </label>
              </div>
            </div>

            <Button type="submit" block size="lg" loading={isSubmitting}>
              Create account
            </Button>
          </form>

          <p className={styles.switchLine}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
