import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import LandingPage from '../features/landing/LandingPage';
import { useAuth } from '../context/AuthContext';

const PsychologistListPage = lazy(() => import('../features/psychologists/PsychologistListPage'));
const ServiceGuidePage = lazy(() => import('../features/psychologists/ServiceGuidePage'));
const PractitionerProfilePage = lazy(() => import('../features/psychologists/PractitionerProfilePage'));
const WellnessPage = lazy(() => import('../features/wellness/WellnessPage'));
const GroundingPage = lazy(() => import('../features/wellness/GroundingPage'));
const MySchedulesPage = lazy(() => import('../features/schedules/MySchedulesPage'));
const ClientAccountPage = lazy(() => import('../features/account/ClientAccountPage'));
const AuthPage = lazy(() => import('../features/auth/AuthPage'));
const AboutPage = lazy(() => import('../features/about/AboutPage'));

// Admin Panel (Role: 'admin')
const AdminLayout = lazy(() =>
  import('../features/admin/layouts/AdminLayout')
);

const AdminDashboardPage = lazy(() =>
  import('../features/admin/pages/AdminDashboardPage')
);

const AdminUsersPage = lazy(() =>
  import('../features/admin/pages/AdminUsersPage')
);

const AdminPsychologistsPage = lazy(() =>
  import('../features/admin/pages/AdminPsychologistsPage')
);

const AdminSchedulesPage = lazy(() =>
  import('../features/admin/pages/AdminSchedulesPage')
);

const AdminTransactionsPage = lazy(() =>
  import('../features/admin/pages/AdminTransactionsPage')
);

const AdminReportsPage = lazy(() =>
  import('../features/admin/pages/AdminReportsPage')
);

const AdminSettingsPage = lazy(() =>
  import('../features/admin/pages/AdminSettingsPage')
);

// Psychologist Portal (Role: 'psychologist')
const PsychologistPortalContextWrapper = lazy(async () => {
  const [{ Outlet }, { PsychologistPortalProvider }] = await Promise.all([
    import('react-router-dom'),
    import('../features/psychologist-portal/context/PsychologistPortalContext'),
  ]);

  return {
    default: function PsychologistProviderShell() {
      return (
        <PsychologistPortalProvider>
          <Outlet />
        </PsychologistPortalProvider>
      );
    },
  };
});
const PsychologistLayout = lazy(() =>
  import('../features/psychologist-portal/components/PsychologistLayout')
);
const PsychologistDashboardPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistDashboardPage')
);
const PsychologistSessionsPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistSessionsPage')
);
const PsychologistSchedulesPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistSchedulesPage')
);
const PsychologistSummariesPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistSummariesPage')
);
const PsychologistEarningsPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistEarningsPage')
);
const PsychologistProfilePage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistProfilePage')
);
const PsychologistSupportPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistSupportPage')
);
const PsychologistSessionRoomPage = lazy(() =>
  import('../features/psychologist-portal/pages/PsychologistSessionRoomPage')
);

function RouteFallback() {
  return (
    <div className="min-h-[60dvh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md space-y-3 animate-pulse" aria-label="Memuat halaman">
        <div className="h-4 w-28 rounded-full bg-humind-neutral-100 mx-auto" />
        <div className="h-8 w-3/4 rounded-full bg-humind-neutral-100 mx-auto" />
        <div className="h-32 w-full rounded-3xl bg-humind-surface mt-4" />
      </div>
    </div>
  );
}

function RequireRole({ allowedRoles, children, notice }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search,
          notice: notice || 'Masuk terlebih dahulu untuk mengakses halaman ini.',
        }}
      />
    );
  }

if (allowedRoles && !allowedRoles.includes(role)) {
  const fallbackRoute =
    role === 'admin'
      ? '/admin'
      : role === 'psychologist'
        ? '/psychologist'
        : role === 'client'
          ? '/my-schedules'
          : '/';

  return <Navigate to={fallbackRoute} replace />;
}

  return children;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/register" element={<AuthPage initialMode="register" />} />

{/* Admin Panel (Role: 'admin') */}
<Route
  path="/admin"
  element={
    <RequireRole
      allowedRoles={['admin']}
      notice="Masuk menggunakan akun administrator untuk membuka Admin Panel."
    >
      <AdminLayout />
    </RequireRole>
  }
>
<Route index element={<AdminDashboardPage />} />

<Route path="users" element={<AdminUsersPage />} />

<Route
  path="psychologists"
  element={<AdminPsychologistsPage />}
/>

<Route
  path="schedules"
  element={<AdminSchedulesPage />}
/>

<Route
  path="transactions"
  element={<AdminTransactionsPage />}
/>

<Route path="reports" element={<AdminReportsPage />} />

<Route path="settings" element={<AdminSettingsPage />} />

<Route path="*" element={<Navigate to="/admin" replace />} />
</Route>

        {/* Portal Khusus Psikolog Mitra (SIPP Terverifikasi) */}
        <Route
          path="/psychologist"
          element={
            <RequireRole
              allowedRoles={['psychologist']}
              notice="Masuk menggunakan akun Psikolog Mitra terverifikasi untuk membuka Portal Praktisi."
            >
              <PsychologistPortalContextWrapper />
            </RequireRole>
          }
        >
          {/* Ruang Sesi Telekonseling 50 Menit (Focused Full-Screen Workspace) */}
          <Route path="room/:sessionId" element={<PsychologistSessionRoomPage />} />

          {/* Dashboard & Menu Utama (Dengan Sidebar) */}
          <Route element={<PsychologistLayout />}>
            <Route index element={<PsychologistDashboardPage />} />
            <Route path="sessions" element={<PsychologistSessionsPage />} />
            <Route path="schedules" element={<PsychologistSchedulesPage />} />
            <Route path="summaries" element={<PsychologistSummariesPage />} />
            <Route path="earnings" element={<PsychologistEarningsPage />} />
            <Route path="profile" element={<PsychologistProfilePage />} />
            <Route path="support" element={<PsychologistSupportPage />} />
            <Route path="*" element={<Navigate to="/psychologist" replace />} />
          </Route>
        </Route>

        {/* Publik & Klien Mahasiswa */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/psychologists" element={<PsychologistListPage />} />
          <Route path="/psychologists/guide" element={<ServiceGuidePage />} />
          <Route path="/psychologists/:practitionerId" element={<PractitionerProfilePage />} />
          <Route path="/wellness" element={<WellnessPage />} />
          <Route path="/wellness/grounding" element={<GroundingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/my-schedules"
            element={
              <RequireRole
                allowedRoles={['client']}
                notice="Masuk terlebih dahulu untuk melihat jadwal dan riwayat sesimu."
              >
                <MySchedulesPage />
              </RequireRole>
            }
          />
          <Route
            path="/account"
            element={
              <RequireRole
                allowedRoles={['client']}
                notice="Masuk terlebih dahulu untuk mengelola profil, kontak darurat, dan riwayat pembayaranmu."
              >
                <ClientAccountPage />
              </RequireRole>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
