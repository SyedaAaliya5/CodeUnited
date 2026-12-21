import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/index.js';
import { ErrorBoundary } from './components/common/index.js';
import { AuthProvider } from './context/AuthContext.jsx';
import {
  AdminDashboardPage,
  BillingPage,
  DashboardPage,
  ForgotPasswordPage,
  HelpSupportPage,
  HomePage,
  LoginPage,
  MyProjectsPage,
  NewProjectPage,
  PricingPage,
  ProfileSetupPage,
  ProjectBriefsPage,
  ProjectDetailsPage,
  ResetPasswordPage,
  SecuritySettingsPage,
  SignUpPage,
  SystemStatusPage,
  ToolComingSoonPage,
  VerifyEmailPage,
} from './pages/index.js';

function ScrollToTopOnRouteChange() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTopOnRouteChange />
          <Routes>
            {/* Public landing page & pricing */}
            <Route path="/" element={<HomePage />} />
            <Route path="/pricing" element={<PricingPage />} />

            {/* Authentication routes */}
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <PublicOnlyRoute>
                  <SignUpPage />
                </PublicOnlyRoute>
              }
            />
            <Route path="/get-started" element={<Navigate to="/signup" replace />} />
            <Route path="/register" element={<Navigate to="/signup" replace />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route
              path="/forgot-password"
              element={
                <PublicOnlyRoute>
                  <ForgotPasswordPage />
                </PublicOnlyRoute>
              }
            />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected workspace routes */}
            <Route
              path="/profile-setup"
              element={
                <ProtectedRoute>
                  <ProfileSetupPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/projects/new"
              element={
                <ProtectedRoute>
                  <NewProjectPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/projects/:id"
              element={
                <ProtectedRoute>
                  <ProjectDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/projects"
              element={
                <ProtectedRoute>
                  <MyProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/briefs"
              element={
                <ProtectedRoute>
                  <ProjectBriefsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/help"
              element={
                <ProtectedRoute>
                  <HelpSupportPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/billing"
              element={
                <ProtectedRoute>
                  <BillingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/security"
              element={
                <ProtectedRoute>
                  <SecuritySettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']} blockDemo>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tools/:slug"
              element={
                <ProtectedRoute>
                  <ToolComingSoonPage />
                </ProtectedRoute>
              }
            />

            {/* System diagnostics */}
            <Route path="/status" element={<SystemStatusPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
