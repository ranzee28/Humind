import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CaretDown,
  EyeSlash,
  UserCircle,
  CalendarBlank,
  SignOut,
  SlidersHorizontal,
  Stethoscope,
  ShieldCheck,
  GearSix,
  Receipt,
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import HumindLogo from '../common/HumindLogo';
import { ActionPill } from '../common/Button';
import { NAV_SECTIONS } from './navConfig';
import { useAuth } from '../../context/AuthContext';
import IdentityModal from '../../features/auth/IdentityModal';

function NavItem({ item, onClick, isMobile = false }) {
  const Icon = item.icon;

  const content = (
    <>
      <div className="w-9 h-9 rounded-xl bg-humind-primary-50 text-humind-cobalt flex items-center justify-center shrink-0 transition-colors duration-200 group-hover:bg-humind-cobalt group-hover:text-white">
        <Icon weight="duotone" className="w-4 h-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-humind-ink group-hover:text-humind-cobalt transition-colors whitespace-nowrap">
            {item.title}
          </span>
          {item.badge && (
            <span className="shrink-0 px-2 py-0.5 text-[10px] font-semibold rounded-md bg-humind-surface text-humind-neutral-600 leading-none">
              {item.badge}
            </span>
          )}
        </div>
        <p className="text-xs text-humind-neutral-500 mt-0.5 leading-relaxed">
          {item.desc}
        </p>
      </div>
    </>
  );

  const containerClass = `group flex items-start gap-3 p-2.5 rounded-2xl transition-colors duration-200 ${
    isMobile ? 'hover:bg-white' : 'hover:bg-humind-surface'
  }`;

  if (item.to) {
    return (
      <Link to={item.to} onClick={onClick} className={containerClass}>
        {content}
      </Link>
    );
  }

  return (
    <div className={`${containerClass} opacity-75 cursor-default`}>
      {content}
    </div>
  );
}

function MegaDropdown({ section, onItemClick }) {
  const PromoIcon = section.promo.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={`absolute top-full mt-3 p-1.5 rounded-[26px] bg-humind-ink/[0.04] ring-1 ring-humind-ink/[0.06] shadow-hero z-50 ${
        section.align === 'center'
          ? `left-1/2 -translate-x-1/2 ${section.width}`
          : `left-0 ${section.width}`
      }`}
    >
      <div className="bg-white rounded-[20px] p-4 grid grid-cols-12 gap-4">
        <div className="col-span-5 bg-humind-cobalt text-white rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center mb-3">
              <PromoIcon weight="duotone" className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <h4 className="font-sans text-sm font-semibold leading-snug text-white">
              {section.promo.title}
            </h4>
            <p className="text-xs text-white/80 mt-2 leading-relaxed">
              {section.promo.desc}
            </p>
          </div>
          {section.promo.tag && (
            <span className="mt-4 inline-flex self-start text-[11px] font-semibold text-humind-ink bg-humind-lime px-2.5 py-1 rounded-full">
              {section.promo.tag}
            </span>
          )}
        </div>

        <div className="col-span-7 flex flex-col justify-center py-1">
          <div className="text-xs font-semibold text-humind-neutral-400 mb-2 px-2.5">
            {section.menuTitle}
          </div>
          <div className={section.columns === 2 ? 'grid grid-cols-1 gap-1' : 'space-y-1'}>
            {section.items.map((item) => (
              <NavItem
                key={item.title}
                item={item}
                onClick={(e) => onItemClick(e, item)}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileOpenSection, setMobileOpenSection] = useState('services');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isIdentityModalOpen, setIsIdentityModalOpen] = useState(false);

  const navContainerRef = useRef(null);
  const userMenuRef = useRef(null);
  const location = useLocation();
  const { user, isAuthenticated, isPsychologist, displayName, logout } = useAuth();

  useEffect(() => {
    function handleClickOutside(event) {
      if (navContainerRef.current && !navContainerRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setActiveDropdown(null);
        setIsUserMenuOpen(false);
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    setActiveDropdown(null);
    setIsUserMenuOpen(false);
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogoClick = (e) => {
    setActiveDropdown(null);
    setIsOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleItemClick = (e, item) => {
    setActiveDropdown(null);
    setIsOpen(false);
    if (item.scrollTarget && location.pathname === '/') {
      e?.preventDefault();
      const el = document.getElementById(item.scrollTarget);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const toggleDropdown = (name) => {
    setIsUserMenuOpen(false);
    setActiveDropdown((prev) => (prev === name ? null : name));
  };

  const isSchedulesActive = location.pathname === '/my-schedules';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px] gap-4">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={handleLogoClick}
            className="group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-xl"
            aria-label="Humind Beranda"
          >
            <HumindLogo variant="light" />
          </Link>

          {/* Desktop Navigation, strictly single line */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden lg:flex items-center gap-1"
            ref={navContainerRef}
          >
            {NAV_SECTIONS.map((section) => {
              const isSelected = activeDropdown === section.id;
              return (
                <div key={section.id} className="relative">
                  <button
                    type="button"
                    onClick={() => toggleDropdown(section.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                      isSelected
                        ? 'text-humind-cobalt bg-humind-primary-50'
                        : 'text-humind-ink hover:text-humind-cobalt hover:bg-humind-surface'
                    }`}
                    aria-expanded={isSelected}
                  >
                    <span>{section.label}</span>
                    <CaretDown
                      weight="bold"
                      className={`w-3.5 h-3.5 transition-transform duration-300 ease-humind ${
                        isSelected ? 'rotate-180 text-humind-cobalt' : 'text-humind-neutral-500'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence>
                    {isSelected && (
                      <MegaDropdown
                        section={section}
                        onItemClick={handleItemClick}
                      />
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>

          {/* Desktop Action Area — Dynamic Auth State */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <>
                {isPsychologist ? (
                  <Link
                    to="/psychologist"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap bg-humind-primary-50 text-humind-cobalt hover:bg-humind-cobalt hover:text-white transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                  >
                    <Stethoscope weight="duotone" className="w-4 h-4" aria-hidden="true" />
                    <span>Portal Praktisi</span>
                  </Link>
                ) : (
                  <Link
                    to="/my-schedules"
                    className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt ${
                      isSchedulesActive
                        ? 'bg-humind-primary-50 text-humind-cobalt'
                        : 'text-humind-ink hover:text-humind-cobalt hover:bg-humind-surface'
                    }`}
                  >
                    Jadwal Saya
                  </Link>
                )}

                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDropdown(null);
                      setIsUserMenuOpen((prev) => !prev);
                    }}
                    aria-expanded={isUserMenuOpen}
                    className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-humind-surface hover:bg-humind-primary-50 border border-humind-neutral-200/80 text-xs font-semibold text-humind-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                  >
                    <span className="w-7 h-7 rounded-full bg-humind-cobalt text-white flex items-center justify-center shrink-0">
                      {isPsychologist ? (
                        <ShieldCheck weight="duotone" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                      ) : user?.isAnonymous ? (
                        <EyeSlash weight="duotone" className="w-3.5 h-3.5 text-humind-lime" aria-hidden="true" />
                      ) : (
                        <UserCircle weight="duotone" className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <span className="max-w-[140px] truncate">{displayName}</span>
                    <CaretDown
                      weight="bold"
                      className={`w-3 h-3 text-humind-neutral-500 transition-transform duration-200 ${
                        isUserMenuOpen ? 'rotate-180 text-humind-cobalt' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence>
                    {isUserMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute right-0 top-full mt-3 w-64 p-1.5 rounded-[24px] bg-humind-ink/[0.04] ring-1 ring-humind-ink/[0.06] shadow-hero z-50"
                      >
                        <div className="bg-white rounded-[18px] p-3 space-y-2">
                          <div className="px-2.5 py-2 rounded-xl bg-humind-surface space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-humind-ink truncate">
                                {displayName}
                              </span>
                              {isPsychologist ? (
                                <span className="px-2 py-0.5 rounded-full bg-humind-cobalt text-humind-lime text-[10px] font-semibold shrink-0">
                                  Psikolog
                                </span>
                              ) : user?.isAnonymous ? (
                                <span className="px-2 py-0.5 rounded-full bg-humind-cobalt text-humind-lime text-[10px] font-semibold shrink-0">
                                  Anonim
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[11px] text-humind-neutral-500 truncate">
                              {isPsychologist ? user?.sippNumber || user?.email : user?.email}
                            </p>
                          </div>

                          <div className="space-y-0.5 pt-1">
                            {isPsychologist ? (
                              <Link
                                to="/psychologist"
                                onClick={() => setIsUserMenuOpen(false)}
                                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-humind-ink hover:bg-humind-surface hover:text-humind-cobalt transition-colors"
                              >
                                <Stethoscope weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                                <span>Buka Portal Praktisi</span>
                              </Link>
                            ) : (
                              <>
                                <Link
                                  to="/account"
                                  onClick={() => setIsUserMenuOpen(false)}
                                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-humind-ink hover:bg-humind-surface hover:text-humind-cobalt transition-colors"
                                >
                                  <GearSix weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                                  <span>Pengaturan Akun</span>
                                </Link>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsUserMenuOpen(false);
                                    setIsIdentityModalOpen(true);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-humind-ink hover:bg-humind-surface hover:text-humind-cobalt transition-colors text-left"
                                >
                                  <SlidersHorizontal weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                                  <span>Atur Mode Anonim & Alias</span>
                                </button>

                                <Link
                                  to="/account?tab=payments"
                                  onClick={() => setIsUserMenuOpen(false)}
                                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-humind-ink hover:bg-humind-surface hover:text-humind-cobalt transition-colors"
                                >
                                  <Receipt weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                                  <span>Riwayat Pembayaran</span>
                                </Link>

                                <Link
                                  to="/my-schedules"
                                  onClick={() => setIsUserMenuOpen(false)}
                                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-humind-ink hover:bg-humind-surface hover:text-humind-cobalt transition-colors"
                                >
                                  <CalendarBlank weight="duotone" className="w-4 h-4 text-humind-cobalt" aria-hidden="true" />
                                  <span>Sesi Konseling Saya</span>
                                </Link>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setIsUserMenuOpen(false);
                                logout();
                              }}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                            >
                              <SignOut weight="bold" className="w-4 h-4" aria-hidden="true" />
                              <span>Keluar</span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-humind-ink hover:text-humind-cobalt hover:bg-humind-surface whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
                >
                  Masuk
                </Link>
                <Link
                  to="/psychologists"
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt rounded-full"
                >
                  <ActionPill tone="ink" size="sm">
                    Mulai Konseling
                  </ActionPill>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger Morph Toggle */}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="lg:hidden relative w-10 h-10 rounded-full bg-humind-surface text-humind-ink flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-humind-cobalt"
            aria-label={isOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={isOpen}
          >
            <span className="w-5 h-3.5 relative flex flex-col justify-between">
              <span
                className={`block h-[2px] w-full bg-humind-ink rounded-full transition-transform duration-300 ease-humind origin-center ${
                  isOpen ? 'translate-y-[6px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[2px] w-full bg-humind-ink rounded-full transition-opacity duration-200 ${
                  isOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`block h-[2px] w-full bg-humind-ink rounded-full transition-transform duration-300 ease-humind origin-center ${
                  isOpen ? '-translate-y-[6px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden border-t border-humind-neutral-100 bg-white"
          >
            <div className="max-w-[1400px] mx-auto px-4 pt-4 pb-6 space-y-3">
              {isAuthenticated && (
                <div className="p-3.5 rounded-2xl bg-humind-surface flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-humind-cobalt text-white flex items-center justify-center shrink-0">
                      {isPsychologist ? (
                        <ShieldCheck weight="duotone" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
                      ) : user?.isAnonymous ? (
                        <EyeSlash weight="duotone" className="w-4 h-4 text-humind-lime" aria-hidden="true" />
                      ) : (
                        <UserCircle weight="duotone" className="w-5 h-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-humind-ink truncate">{displayName}</p>
                      <p className="text-[11px] text-humind-neutral-500">
                        {isPsychologist
                          ? user?.sippNumber || 'Psikolog Mitra Terverifikasi'
                          : user?.isAnonymous
                            ? 'Mode Curhat Anonim aktif'
                            : 'Menggunakan nama asli'}
                      </p>
                    </div>
                  </div>
                  {!isPsychologist && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        setIsIdentityModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-full bg-white text-xs font-semibold text-humind-cobalt border border-humind-neutral-200 shrink-0"
                    >
                      Ubah
                    </button>
                  )}
                </div>
              )}

              {NAV_SECTIONS.map((section, idx) => (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="border-b border-humind-neutral-100 pb-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setMobileOpenSection((prev) => (prev === section.id ? null : section.id))
                    }
                    className="w-full flex items-center justify-between px-2 py-2 text-base font-sans font-semibold text-humind-ink"
                  >
                    <span>{section.mobileLabel || section.label}</span>
                    <CaretDown
                      weight="bold"
                      className={`w-4 h-4 text-humind-neutral-400 transition-transform duration-300 ease-humind ${
                        mobileOpenSection === section.id ? 'rotate-180 text-humind-cobalt' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {mobileOpenSection === section.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="p-2 mt-1 space-y-1 bg-humind-surface rounded-2xl">
                          {section.items.map((item) => (
                            <NavItem
                              key={item.title}
                              item={item}
                              isMobile
                              onClick={(e) => handleItemClick(e, item)}
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}

              <div className="pt-2 flex flex-col gap-2.5">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={isPsychologist ? '/psychologist' : '/my-schedules'}
                      onClick={() => setIsOpen(false)}
                      className="w-full text-center py-3 px-5 rounded-full border border-humind-neutral-200 text-sm font-semibold text-humind-ink hover:bg-humind-surface transition-colors"
                    >
                      {isPsychologist ? 'Portal Praktisi' : 'Jadwal Saya'}
                    </Link>
                    {!isPsychologist && (
                      <Link
                        to="/account"
                        onClick={() => setIsOpen(false)}
                        className="w-full text-center py-3 px-5 rounded-full bg-humind-surface text-sm font-semibold text-humind-ink hover:bg-humind-primary-50 hover:text-humind-cobalt transition-colors"
                      >
                        Pengaturan Akun & Pembayaran
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        logout();
                      }}
                      className="w-full py-2.5 px-5 rounded-full text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      Keluar
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setIsOpen(false)}
                      className="w-full text-center py-3 px-5 rounded-full border border-humind-neutral-200 text-sm font-semibold text-humind-ink hover:bg-humind-surface transition-colors"
                    >
                      Masuk Akun
                    </Link>
                    <Link
                      to="/psychologists"
                      onClick={() => setIsOpen(false)}
                      className="w-full block"
                    >
                      <ActionPill tone="ink" size="md" className="w-full">
                        Mulai Konseling
                      </ActionPill>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <IdentityModal
        isOpen={isIdentityModalOpen}
        onClose={() => setIsIdentityModalOpen(false)}
      />
    </header>
  );
}
