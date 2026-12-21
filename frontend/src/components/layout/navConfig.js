import {
  ChatCircleText,
  UserCheck,
  GraduationCap,
  Wind,
  Smiley,
  ShieldCheck,
  Heart,
  UserPlus,
  Question,
} from '@phosphor-icons/react';

export const NAV_SECTIONS = [
  {
    id: 'services',
    label: 'Layanan',
    width: 'w-[540px]',
    promo: {
      icon: ChatCircleText,
      title: 'Temukan ruang konseling yang pas untukmu',
      desc: 'Terhubung dengan psikolog klinis berizin SIPP melalui chat, suara, atau video.',
      tag: 'Ruang Aman Konseling',
    },
    menuTitle: 'Pilihan Layanan',
    items: [
      {
        title: 'Humind for Individual',
        desc: 'Sesi 50 menit bersama psikolog klinis terverifikasi HIMPSI.',
        to: '/psychologists',
        icon: UserCheck,
      },
      {
        title: 'Humind for Campus',
        desc: 'Kemitraan kampus, BEM, dan subsidi kuota konseling mahasiswa.',
        badge: 'Segera',
        icon: GraduationCap,
      },
    ],
  },
  {
    id: 'selfcare',
    label: 'Self-Care',
    mobileLabel: 'Self-Care & Relaksasi',
    width: 'w-[540px]',
    promo: {
      icon: Wind,
      title: 'Pulihkan energi mentalmu secara mandiri',
      desc: 'Alat sederhana untuk meredakan cemas dan memantau emosi harian tanpa login.',
      tag: '100% Gratis',
    },
    menuTitle: 'Alat Relaksasi Mandiri',
    items: [
      {
        title: 'Latihan Napas 60 Detik',
        desc: 'Panduan Box Breathing (4-4-4) untuk meredakan panik dan overthinking.',
        to: '/wellness/grounding',
        icon: Wind,
      },
      {
        title: 'Daily Mood Tracker',
        desc: 'Catat suasana hati harian dan pemicu stres kuliahmu.',
        to: '/wellness',
        icon: Smiley,
      },
    ],
  },
  {
    id: 'about',
    label: 'Tentang Kami',
    width: 'w-[620px] max-w-[calc(100vw-2rem)]',
    align: 'center',
    columns: 2,
    promo: {
      icon: ShieldCheck,
      title: 'Transparansi etika dan privasi penuh',
      desc: 'Setiap sesi dilindungi kode etik psikologi Indonesia dan opsi nama samaran.',
      tag: 'Standar HIMPSI',
    },
    menuTitle: 'Mengenal Humind',
    items: [
      {
        title: '100% Psikolog SIPP',
        desc: 'Seluruh mitra terverifikasi izin praktik aktif HIMPSI.',
        to: '/psychologists',
        icon: ShieldCheck,
      },
      {
        title: 'Lebih Dekat dengan Humind',
        desc: 'Visi, misi, dan nilai ruang aman yang kami pegang.',
        to: '/about',
        icon: Heart,
      },
      {
        title: 'Gabung Mitra Psikolog',
        desc: 'Kolaborasi praktik bagi psikolog klinis berlisensi SIPP.',
        badge: 'Segera',
        icon: UserPlus,
      },
      {
        title: 'Pertanyaan Umum',
        desc: 'Jawaban ringkas seputar durasi, privasi, dan metode sesi.',
        to: '/#faq',
        scrollTarget: 'faq',
        icon: Question,
      },
    ],
  },
];
