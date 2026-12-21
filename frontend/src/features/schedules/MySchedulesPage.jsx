import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarBlank,
  Clock,
  EyeSlash,
  ShieldCheck,
  Wind,
} from '@phosphor-icons/react';
import { ActionPill } from '../../components/common/Button';

export default function MySchedulesPage() {
  const [activeTab, setActiveTab] = useState('upcoming');

  return (
    <div className="bg-white pb-16">
      {/* Framed Cobalt Header */}
      <section className="px-3 sm:px-5 lg:px-6 pt-1 pb-8">
        <div className="max-w-[1400px] mx-auto rounded-[28px] sm:rounded-[36px] bg-humind-cobalt text-white p-7 sm:p-10 lg:p-14 shadow-hero flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold tracking-[-0.015em] leading-[1.12] text-white">
                Sesi konseling{' '}
                <span className="text-humind-lime">saya.</span>
              </h1>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-[50ch]">
                Pantau jadwal konsultasi yang akan datang, metode sesi pilihanmu, serta riwayat pertemuan bersama psikolog berizin SIPP.
              </p>
            </div>
          </div>

          <Link
            to="/psychologists"
            className="self-start lg:self-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-lime rounded-full"
          >
            <ActionPill tone="white" size="lg">
              Mulai Konseling
            </ActionPill>
          </Link>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean Tab Switcher */}
        <div className="flex items-center gap-2" role="tablist" aria-label="Filter status jadwal">
          {[
            { id: 'upcoming', label: 'Mendatang (0)' },
            { id: 'history', label: 'Riwayat Sesi (0)' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                  active
                    ? 'bg-humind-ink text-white'
                    : 'bg-humind-surface text-humind-neutral-700 hover:bg-humind-primary-50 hover:text-humind-cobalt'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Composed Double-Bezel Empty State */}
        <div className="p-2 rounded-[30px] bg-humind-surface ring-1 ring-humind-ink/[0.06]">
          <div className="bg-white rounded-[22px] p-8 sm:p-12 text-center space-y-6">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center">
              <CalendarBlank weight="duotone" className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.015em] text-humind-ink">
                {activeTab === 'upcoming'
                  ? 'Belum ada sesi konsultasi aktif.'
                  : 'Belum ada riwayat sesi selesai.'}
              </h2>
              <p className="text-sm text-humind-neutral-600 leading-relaxed">
                {activeTab === 'upcoming'
                  ? 'Jadwalkan sesi pertamamu bersama psikolog klinis berizin SIPP. Kamu bisa memilih Chat, Voice Call, atau Video Call dengan opsi anonim.'
                  : 'Seluruh ringkasan jadwal yang telah selesai akan tercatat rapi di sini setelah sesi pertamamu berlangsung.'}
              </p>
            </div>

            {/* Calm Reassurance Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-2 text-left">
              <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5">
                <Clock weight="duotone" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
                <p className="text-xs font-semibold text-humind-ink">50 menit penuh</p>
                <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                  Waktu cukup lega untuk bercerita tanpa terburu-buru.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5">
                <EyeSlash weight="duotone" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
                <p className="text-xs font-semibold text-humind-ink">Opsi nama samaran</p>
                <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                  Mode anonim dapat diaktifkan sebelum sesi dimulai.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-humind-surface space-y-1.5">
                <ShieldCheck weight="duotone" className="w-5 h-5 text-humind-cobalt" aria-hidden="true" />
                <p className="text-xs font-semibold text-humind-ink">Terverifikasi HIMPSI</p>
                <p className="text-[11px] text-humind-neutral-500 leading-relaxed">
                  Seluruh mitra konselor memiliki nomor SIPP aktif.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/psychologists"
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
              >
                <ActionPill tone="ink" size="md">
                  Mulai Konseling
                </ActionPill>
              </Link>
              <Link
                to="/wellness/grounding"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-humind-ink bg-humind-surface hover:bg-humind-primary-50 hover:text-humind-cobalt transition-colors"
              >
                <Wind weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                <span>Latihan Napas 60s</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
