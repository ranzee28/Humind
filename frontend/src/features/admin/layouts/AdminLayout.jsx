
import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  SquaresFour,
  Users,
  Stethoscope,
  CalendarCheck,
  CreditCard,
  ChartBar,
  Gear,
  SignOut,
  List,
  X,
  Bank,
  Headset,
  Tag,
  ShieldCheck,
} from '@phosphor-icons/react';

import HumindLogo from '../../../components/common/HumindLogo';
import { useAuth } from '../../../context/AuthContext';

const adminMenuGroups = [
  {
    title: 'Menu Utama',
    items: [
      { label: 'Dashboard', path: '/admin', icon: SquaresFour, end: true },
      { label: 'Pengguna', path: '/admin/users', icon: Users },
      { label: 'Praktisi', path: '/admin/psychologists', icon: Stethoscope },
      { label: 'Jadwal Konseling', path: '/admin/schedules', icon: CalendarCheck },
      { label: 'Transaksi', path: '/admin/transactions', icon: CreditCard },
    ],
  },
  {
    title: 'Operasional & Master',
    items: [
      { label: 'Pencairan Dana', path: '/admin/payouts', icon: Bank },
      { label: 'Tiket Bantuan', path: '/admin/tickets', icon: Headset },
      { label: 'Katalog & Tarif', path: '/admin/catalog', icon: Tag },
      { label: 'Laporan', path: '/admin/reports', icon: ChartBar },
    ],
  },
  {
    title: 'Sistem',
    items: [
      { label: 'Audit Log', path: '/admin/audit-logs', icon: ShieldCheck },
      { label: 'Pengaturan', path: '/admin/settings', icon: Gear },
    ],
  },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout, displayName } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-humind-surface text-humind-ink lg:flex">

      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-humind-neutral-200 p-4 flex items-center justify-between">
        <HumindLogo variant="light" />

        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-xl hover:bg-humind-surface"
          aria-label="Buka navigasi admin"
        >
          {sidebarOpen ? <X size={22} /> : <List size={22} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-64 bg-white border-r border-humind-neutral-200
          flex flex-col transition-transform duration-300
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="p-6 border-b border-humind-neutral-100">
          <HumindLogo variant="light" />
          <p className="mt-3 text-xs font-semibold tracking-wider text-humind-neutral-500 uppercase">
            Administration Panel
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-5 overflow-y-auto">
          {adminMenuGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-humind-neutral-400">
                {group.title}
              </p>

              {group.items.map((menu) => {
                const Icon = menu.icon;

                return (
                  <NavLink
                    key={menu.path}
                    to={menu.path}
                    end={menu.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `
                      flex items-center gap-3 px-3 py-2.5 rounded-xl
                      text-sm font-semibold transition-colors
                      ${
                        isActive
                          ? 'bg-humind-cobalt text-white'
                          : 'text-humind-neutral-600 hover:bg-humind-surface hover:text-humind-ink'
                      }
                    `}
                  >
                    <Icon size={19} weight="duotone" />
                    {menu.label}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-humind-neutral-100">
          <div className="mb-3 px-3">
            <p className="text-xs font-semibold text-humind-ink truncate">
              {displayName || 'Administrator'}
            </p>
            <p className="text-[11px] text-humind-neutral-500">
              Administrator Humind
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <SignOut size={19} weight="bold" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup navigasi"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-humind-ink/40 lg:hidden"
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
