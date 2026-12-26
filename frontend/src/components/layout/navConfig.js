import {
  ChatCircleText,
  UserCheck,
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
      desc: 'Pilih Konselor Sebaya atau Psikolog lewat chat, suara, atau video dengan tarif sama.',
      tag: 'Ruang Aman Konseling',
    },
    menuTitle: 'Pilihan Layanan',
    items: [
      {
        title: 'Sesi Konseling',
        desc: 'Sesi 50 menit bersama Konselor Sebaya atau Psikolog sesuai kebutuhanmu.',
        to: '/konseling',
        icon: UserCheck,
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
        title: 'Latihan Napas',
        desc: 'Panduan Box Breathing, 4–7–8, dan Napas Lega untuk menenangkan pikiran.',
        to: '/self-care/latihan-napas',
        icon: Wind,
      },
      {
        title: 'Daily Mood Tracker',
        desc: 'Catat suasana hati harian dan pemicu stres kuliahmu.',
        to: '/self-care/mood-tracker',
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
      desc: 'Setiap sesi menjaga kerahasiaan sesuai etika profesi dan mendukung opsi nama samaran.',
      tag: 'Privasi Terjaga',
    },
    menuTitle: 'Mengenal Humind',
    items: [
      {
        title: 'Lebih Dekat dengan Humind',
        desc: 'Visi, misi, dan nilai ruang aman yang kami pegang.',
        to: '/about',
        icon: Heart,
      },
      {
        title: 'Gabung Sebagai Mitra',
        desc: 'Kolaborasi praktik bagi Psikolog dan Konselor Sebaya.',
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
