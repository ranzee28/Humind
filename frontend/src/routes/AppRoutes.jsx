import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import LandingPage from '../features/landing/LandingPage';
import { useAuth } from '../context/AuthContext';
import {
  findPractitionerBySlugOrId,
  getPractitionerProfilePath,
  getTierPath,
} from '../data/specialties';

const PsychologistListPage = lazy(() => import('../features/psychologists/PsychologistListPage'));
const ServiceGuidePage = lazy(() => import('../features/psychologists/ServiceGuidePage'));
const PractitionerProfilePage = lazy(() => import('../features/psychologists/PractitionerProfilePage'));
const CheckoutSummaryPage = lazy(() => import('../features/checkout/CheckoutSummaryPage'));
const PaymentMethodPage = lazy(() => import('../features/checkout/PaymentMethodPage'));
const QrisPaymentPage = lazy(() => import('../features/checkout/QrisPaymentPage'));
const Dass21Page = lazy(() => import('../features/checkout/Dass21Page'));
const WellnessPage = lazy(() => import('../features/wellness/WellnessPage'));
const GroundingPage = lazy(() => import('../features/wellness/GroundingPage'));
const MySchedulesPage = lazy(() => import('../features/schedules/MySchedulesPage'));
const ClientSessionRoomPage = lazy(() => import('../features/counseling/ClientSessionRoomPage'));
const ClientAccountPage = lazy(() => import('../features/account/ClientAccountPage'));
const AuthPage = lazy(() => import('../features/auth/AuthPage'));
const ForgotPasswordPage = lazy(() => import('../features/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../features/auth/ResetPasswordPage'));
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

const AdminPayoutsPage = lazy(() =>
  import('../features/admin/pages/AdminPayoutsPage')
);

const AdminTicketsPage = lazy(() =>
  import('../features/admin/pages/AdminTicketsPage')
);

const AdminCatalogPage = lazy(() =>
  import('../features/admin/pages/AdminCatalogPage')
);

const AdminAuditLogsPage = lazy(() =>
  import('../features/admin/pages/AdminAuditLogsPage')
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
  const { isAuthenticated, isHydrating, role } = useAuth();
  const location = useLocation();

  if (isHydrating) {
    return <RouteFallback />;
  }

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

function LegacyPsychologistsRedirect() {
  const [searchParams] = useSearchParams();
  const tier = searchParams.get('tier');
  const specialty = searchParams.get('specialty');
  const basePath =
    tier === 'psychologist' || tier === 'counselor' ? getTierPath(tier) : '/konseling';
  const nextParams = new URLSearchParams();
  if (specialty) nextParams.set('specialty', specialty);
  const query = nextParams.toString();
  return <Navigate to={query ? `${basePath}?${query}` : basePath} replace />;
}

function LegacyPractitionerRedirect() {
  const { practitionerId } = useParams();
  const practitioner = findPractitionerBySlugOrId(practitionerId);
  return <Navigate to={getPractitionerProfilePath(practitioner)} replace />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<AuthPage initialMode="login" />} />
        <Route path="/register" element={<AuthPage initialMode="register" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Ruang Sesi Telekonseling Sisi Klien (Focused Full-Screen Workspace) */}
        <Route
          path="/ruang-sesi/:sessionId"
          element={
            <RequireRole
              allowedRoles={['client']}
              notice="Masuk terlebih dahulu untuk membuka ruang sesi konselingmu."
            >
              <ClientSessionRoomPage />
            </RequireRole>
          }
        />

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

<Route path="payouts" element={<AdminPayoutsPage />} />

<Route path="tickets" element={<AdminTicketsPage />} />

<Route path="catalog" element={<AdminCatalogPage />} />

<Route path="audit-logs" element={<AdminAuditLogsPage />} />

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
          <Route path="/konseling" element={<PsychologistListPage defaultTier={null} />} />
          <Route path="/konseling/panduan" element={<ServiceGuidePage />} />
          <Route path="/psikolog" element={<PsychologistListPage defaultTier="psychologist" />} />
          <Route
            path="/psikolog/:practitionerId"
            element={<PractitionerProfilePage expectedTier="psychologist" />}
          />
          <Route path="/konselor" element={<PsychologistListPage defaultTier="counselor" />} />
          <Route
            path="/konselor/:practitionerId"
            element={<PractitionerProfilePage expectedTier="counselor" />}
          />
          {/* Redirect URL lama agar tautan sebelumnya tetap berjalan */}
          <Route path="/psychologists" element={<LegacyPsychologistsRedirect />} />
          <Route
            path="/psychologists/guide"
            element={<Navigate to="/konseling/panduan" replace />}
          />
          <Route path="/psychologists/:practitionerId" element={<LegacyPractitionerRedirect />} />
          <Route path="/self-care/mood-tracker" element={<WellnessPage />} />
          <Route path="/self-care/latihan-napas" element={<GroundingPage />} />
          <Route
            path="/self-care"
            element={<Navigate to="/self-care/mood-tracker" replace />}
          />
          <Route
            path="/wellness"
            element={<Navigate to="/self-care/mood-tracker" replace />}
          />
          <Route
            path="/wellness/grounding"
            element={<Navigate to="/self-care/latihan-napas" replace />}
          />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/pembayaran"
            element={<Navigate to="/pembayaran/ringkasan" replace />}
          />
          <Route
            path="/pembayaran/ringkasan"
            element={
              <RequireRole
                allowedRoles={['client']}
                notice="Masuk terlebih dahulu untuk melihat rangkuman sesi dan melanjutkan pembayaran."
              >
                <CheckoutSummaryPage />
              </RequireRole>
            }
          />
          <Route
            path="/pembayaran/metode"
            element={
              <RequireRole
                allowedRoles={['client']}
                notice="Masuk terlebih dahulu untuk memilih metode pembayaran QRIS."
              >
                <PaymentMethodPage />
              </RequireRole>
            }
          />
          <Route
            path="/pembayaran/qris"
            element={
              <RequireRole
                allowedRoles={['client']}
                notice="Masuk terlebih dahulu untuk menyelesaikan pembayaran QRIS."
              >
                <QrisPaymentPage />
              </RequireRole>
            }
          />
          <Route
            path="/persiapan-sesi/:sessionId"
            element={
              <RequireRole
                allowedRoles={['client']}
                notice="Masuk terlebih dahulu untuk mengisi inventori awal pra-sesi."
              >
                <Dass21Page />
              </RequireRole>
            }
          />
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
