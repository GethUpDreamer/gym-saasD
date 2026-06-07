import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import { useAuth } from './auth/auth-context';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import SystemDashboardPage from './pages/SystemDashboardPage';
import SystemOrganizationsPage from './pages/SystemOrganizationsPage';
import SystemCategoriesPage from './pages/SystemCategoriesPage';
import AthletesPage from './pages/AthletesPage';
import AthleteProfilePage from './pages/AthleteProfilePage';
import SubscriptionsPage from './pages/SubscriptionsPage';
import AttendancePage from './pages/AttendancePage';
import PaymentsPage from './pages/PaymentsPage';
import BadgesPage from './pages/BadgesPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import CalendarPage from './pages/CalendarPage';
import UsersPage from './pages/UsersPage';

export default function App() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={<ProtectedRoute />}
      >
        <Route element={<AdminLayout />}>
          <Route
            index
            element={
              <Navigate
                to={isSuperAdmin ? '/system/dashboard' : '/dashboard'}
                replace
              />
            }
          />
          <Route
            path="dashboard"
            element={
              isSuperAdmin ? <Navigate to="/system/dashboard" replace /> : <DashboardPage />
            }
          />
          <Route
            path="system/dashboard"
            element={
              isSuperAdmin ? <SystemDashboardPage /> : <Navigate to="/dashboard" replace />
            }
          />
          <Route
            path="system/organizations"
            element={
              isSuperAdmin ? <SystemOrganizationsPage /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="system/categories"
            element={
              isSuperAdmin ? <SystemCategoriesPage /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="athletes"
            element={
              isSuperAdmin ? (
                <Navigate to="/system/dashboard" replace />
              ) : (
                <Navigate to="/org/athletes" replace />
              )
            }
          />
          <Route
            path="org/users"
            element={
              isSuperAdmin ? <Navigate to="/system/dashboard" replace /> : <UsersPage />
            }
          />
          <Route
            path="org/calendar"
            element={
              isSuperAdmin ? <Navigate to="/system/dashboard" replace /> : <CalendarPage />
            }
          />
          <Route
            path="org/athletes"
            element={
              isSuperAdmin ? <Navigate to="/system/dashboard" replace /> : <AthletesPage />
            }
          />
          <Route
            path="athletes/:id"
            element={
              isSuperAdmin ? (
                <Navigate to="/system/dashboard" replace />
              ) : (
                <AthleteProfilePage />
              )
            }
          />
          <Route
            path="subscriptions"
            element={
              isSuperAdmin ? (
                <Navigate to="/system/dashboard" replace />
              ) : (
                <SubscriptionsPage />
              )
            }
          />
          <Route
            path="attendance"
            element={
              isSuperAdmin ? (
                <Navigate to="/system/dashboard" replace />
              ) : (
                <AttendancePage />
              )
            }
          />
          <Route
            path="payments"
            element={
              isSuperAdmin ? <Navigate to="/system/dashboard" replace /> : <PaymentsPage />
            }
          />
          <Route
            path="badges"
            element={
              isSuperAdmin ? <Navigate to="/system/dashboard" replace /> : <BadgesPage />
            }
          />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

