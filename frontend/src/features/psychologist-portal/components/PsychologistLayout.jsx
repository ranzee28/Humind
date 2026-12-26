import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  SquaresFour,
  CalendarCheck,
  Clock,
  NotePencil,
  UserCircleGear,
  Wallet,
  Headset,
  SignOut,
  ShieldCheck,
  PhoneCall,
  List,
  X,
  ArrowSquareOut,
} from '@phosphor-icons/react';
import HumindLogo from '../../../components/common/HumindLogo';
import { useAuth } from '../../../context/AuthContext';
import { usePsychologistPortal } from '../context/PsychologistPortalContext';

const EASE_HUMIND = [0.22, 1, 0.36, 1];

const PAGE_TITLES = {
  '/psychologist': 'Ringkasan Praktik',
  '/psychologist/sessions': 'Sesi Konseling',
  '/psychologist/schedules': 'Jadwal Praktik',
  '/psychologist/summaries': 'Rangkuman Pasca-Sesi',
  '/psychologist/earnings': 'Pendapatan & Pencairan',
  '/psychologist/profile': 'Profil & SIPP',
  '/psychologist/support': 'Hubungi Tim Admin',
};

export default function PsychologistLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const {
    profile,
    isCounselor,
    todaySessions,
    pendingSummaries,
    openAdminRequestsCount,
    toggleAcceptingClients,
  } = usePsychologistPortal();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navItems = [
    {
      to: '/psychologist',
      label: 'Ringkasan',
      icon: SquaresFour,
      end: true,
    },
    {
      to: '/psychologist/sessions',
      label: 'Sesi Konseling',
      icon: CalendarCheck,
      badge: todaySessions.length > 0 ? String(todaySessions.length) : null,
      badgeTone: 'primary',
    },
    {
      to: '/psychologist/schedules',
      label: 'Jadwal Praktik',
      icon: Clock,
    },
    {
      to: '/psychologist/summaries',
      label: 'Rangkuman',
      icon: NotePencil,
      badge: pendingSummaries.length > 0 ? String(pendingSummaries.length) : null,
      badgeTone: 'attention',
    },
    {
      to: '/psychologist/earnings',
      label: 'Pendapatan',
      icon: Wallet,
    },
    {
      to: '/psychologist/profile',
      label: isCounselor ? 'Profil' : 'Profil & SIPP',
      icon: UserCircleGear,
    },
    {
      to: '/psychologist/support',
      label: 'Hubungi Admin',
      icon: Headset,
      badge: openAdminRequestsCount > 0 ? String(openAdminRequestsCount) : null,
      badgeTone: 'primary',
    },
  ];

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const currentPageTitle = PAGE_TITLES[location.pathname] || 'Portal Praktisi';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand + Role Tag */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2 border-b border-humind-neutral-100">
        <Link
          to="/psychologist"
          className="group flex flex-col gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-xl"
        >
          <HumindLogo variant="light" />
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-humind-cobalt pl-11 -mt-1">
            <ShieldCheck weight="fill" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isCounselor ? 'Portal Konselor Sebaya' : 'Portal Praktisi'}</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden w-9 h-9 rounded-full bg-humind-surface text-humind-neutral-600 hover:text-humind-ink flex items-center justify-center"
          aria-label="Tutup menu praktisi"
        >
          <X weight="bold" className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Menu Portal Psikolog" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-humind-neutral-400">
          Ruang Kerja
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                  isActive
                    ? 'bg-humind-cobalt text-white shadow-soft'
                    : 'text-humind-neutral-700 hover:bg-humind-surface hover:text-humind-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      weight={isActive ? 'fill' : 'duotone'}
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-humind-lime' : 'text-humind-cobalt'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums-clean shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.badgeTone === 'attention'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-humind-primary-50 text-humind-cobalt'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        {/* Compact Clinical Crisis Protocol Box */}
        <div className="pt-5">
          <div className="p-3.5 rounded-2xl bg-humind-surface border border-humind-neutral-200/70 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-humind-ink">
              <PhoneCall weight="duotone" className="w-4 h-4 text-humind-crisis-600 shrink-0" aria-hidden="true" />
              <span>SOP Krisis Darurat</span>
            </div>
            <p className="text-[11px] text-humind-neutral-600 leading-relaxed">
              Bila terdeteksi risiko keselamatan nyawa saat sesi, aktifkan kartu rujukan:
            </p>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white border border-humind-neutral-200/70 text-[11px]">
              <span className="font-semibold text-humind-ink">SEJIWA Kemenkes</span>
              <span className="font-bold text-humind-crisis-600 tabular-nums-clean">119 ext 8</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Bottom Practitioner Card */}
      <div className="p-3 border-t border-humind-neutral-100 space-y-2">
        <div className="p-3 rounded-2xl bg-humind-surface flex items-center gap-3">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name_with_title}
              className="w-10 h-10 rounded-xl object-cover object-top shrink-0 ring-1 ring-humind-ink/10 bg-white"
            />
          ) : (
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ring-1 ring-humind-ink/10 ${
                profile.avatar_tone || 'bg-humind-wellness-50 text-humind-wellness-700'
              }`}
              aria-hidden="true"
            >
              {profile.initials ||
                (profile.full_name_with_title || 'P')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-humind-ink truncate">
              {profile.full_name_with_title}
            </p>
            <p className="text-[11px] font-medium text-humind-cobalt truncate">
              {isCounselor ? 'Konselor Sebaya' : profile.sipp_number}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold text-humind-neutral-600 hover:bg-humind-surface hover:text-humind-ink transition-colors"
          >
            <ArrowSquareOut weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <SignOut weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-humind-surface/75 text-humind-ink flex">
      <div className="humind-grain-overlay" aria-hidden="true" />

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[272px] lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-humind-neutral-200/80 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-humind-ink/50 backdrop-blur-sm z-40 lg:hidden"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: EASE_HUMIND }}
              className="fixed inset-y-0 left-0 w-[280px] max-w-[85vw] bg-white shadow-hero z-50 lg:hidden"
            >
              {renderSidebarContent()}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[272px] overflow-x-hidden">
        {/* Calm Workspace Topbar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-humind-neutral-200/75">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden w-10 h-10 rounded-full bg-humind-surface text-humind-ink flex items-center justify-center hover:bg-humind-primary-50 transition-colors"
                aria-label="Buka menu navigasi praktisi"
              >
                <List weight="bold" className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-sans text-base sm:text-lg font-semibold text-humind-ink truncate">
                  {currentPageTitle}
                </h1>
                <p className="text-[11px] text-humind-neutral-500 hidden sm:block">
                  {todayFormatted} · Waktu Indonesia Barat (WIB)
                </p>
              </div>
            </div>

            {/* Live Availability Toggle (`psychologist_profiles.is_active`) */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2.5 pl-3 pr-2 py-1.5 rounded-full bg-humind-surface border border-humind-neutral-200/80">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-humind-ink">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      profile.is_active ? 'bg-humind-wellness-500' : 'bg-humind-neutral-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">
                    {profile.is_active ? 'Menerima Klien' : 'Sedang Jeda'}
                  </span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.is_active}
                  aria-label="Ubah status menerima klien"
                  onClick={toggleAcceptingClients}
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                    profile.is_active ? 'bg-humind-cobalt' : 'bg-humind-neutral-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      profile.is_active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
