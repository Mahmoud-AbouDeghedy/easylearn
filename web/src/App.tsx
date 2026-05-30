/**
 * App - the route table for the whole single-page app.
 *
 * Public routes:  /login, /register
 * Everything else is wrapped in <ProtectedRoute> and rendered inside <AppLayout>
 * (the sidebar shell). Some routes require a specific role.
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { CatalogPage } from './pages/CatalogPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { MyLearningPage } from './pages/MyLearningPage';
import { CoursePlayerPage } from './pages/CoursePlayerPage';
import { AuthorCoursesPage } from './pages/AuthorCoursesPage';
import { AuthorCourseEditPage } from './pages/AuthorCourseEditPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Authenticated app shell */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/my-learning" element={<MyLearningPage />} />
        <Route path="/learn/:id" element={<CoursePlayerPage />} />

        {/* Author/admin only */}
        <Route
          path="/author/courses"
          element={
            <ProtectedRoute roles={['author', 'admin']}>
              <AuthorCoursesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/author/courses/:id"
          element={
            <ProtectedRoute roles={['author', 'admin']}>
              <AuthorCourseEditPage />
            </ProtectedRoute>
          }
        />

        {/* Admin only */}
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />

        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Route>
    </Routes>
  );
}
