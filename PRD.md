# Product Requirements Document (PRD) — Humind

> **Single Source of Truth (SSOT)** untuk tim Humind (Rozin, Alif, Atta, Laerra, Fadiyah).

| Atribut | Keterangan |
| :--- | :--- |
| **Produk** | **Humind** (*Human – Mind*) |
| **Versi Dokumen** | **v1.6.0** |
| **Status** | Approved Baseline (Selaras dengan implementasi Frontend Klien & Portal Praktisi `/psychologist/*` + `database_skema.md`) |
| **Target Pengguna** | Mahasiswa & Dewasa Muda (18–26 tahun), Psikolog Klinis Berizin SIPP |
| **Platform** | **Fase 1:** Web App Mobile-First Responsive (PWA-Ready) · **Fase 2:** Mobile App (React Native / Expo) |
| **Mitra & Rujukan** | Partner teknologi: **VRASMEDIA IT** (`vrasmedia.com`) · Rujukan etika: **Kode Etik Psikologi HIMPSI** |

---

## 1. Ringkasan Produk & Masalah Utama

### 1.1. Masalah yang Diselesaikan
Mahasiswa dan dewasa muda menghadapi 6 beban utama yang saling berkaitan:
1. **Burnout Tugas & Akademik** (`burnout-tugas`): skripsi macet, beban tugas, kelelahan akademik.
2. **Insomnia & Overthinking** (`insomnia-overthinking`): pikiran berputar malam hari, sulit tidur, cemas sosial.
3. **Krisis Arah Karir** (`krisis-arah-karir`): *quarter-life crisis*, bingung arah karier pascakampus.
4. **Insecurity & Krisis PD** (`insecurity-krisis-pd`): *imposter syndrome*, perbandingan sosial, takut presentasi.
5. **Toxic Circle & Relasi** (`toxic-circle`): batasan pertemanan, konflik relasi, dinamika pasangan/keluarga.
6. **Kecemasan Finansial** (`kecemasan-finansial`): uang kos, UKT, beban finansial keluarga.

Hambatan utama mencari bantuan: **stigma sosial**, **bingung istilah klinis**, **tarif tidak transparan**, dan **alur booking yang rumit**.

### 1.2. Proposisi Nilai Humind
- **Bahasa Manusia:** Pencarian psikolog memakai 6 kategori isu nyata mahasiswa, bukan istilah diagnosis medis.
- **Mode Curhat Anonim:** Identitas legal terpisah dari identitas ruang konseling; psikolog hanya melihat nama alias bila mode anonim aktif.
- **Standarisasi Layanan & Tarif:** Seluruh sesi berdurasi tetap **`50 menit`** dengan tarif seragam berdasarkan metode (`Chat`, `Voice`, `Video`) dan diskon bundling (`1`, `2`, `4` sesi), terpisah dari profil individu psikolog.
- **Jadwal Transparan Berbasis Slot Psikolog:** Aktor psikolog membuka slot praktik rutin; klien memilih tanggal & slot kosong yang tersedia tanpa bolak-balik chat manual.
- **Self-Care Tanpa Login:** Panduan **Box Breathing `60 detik`** dan **Daily Mood Tracker** gratis dan langsung bisa dipakai tanpa akun.
- **Tanpa Kuesioner Pra-Konseling:** Alur booking langsung fokus ke layanan, slot, identitas (Asli/Alias), dan *Informed Consent*.

---

## 2. Identitas Brand & Sistem Desain (Locked)

- **Nama Brand:** **Humind** (wordmark gradasi `#2c84ea` → `#2fb9ab` di latar terang; putih di latar Cobalt).
- **Logo:** `humind_logo-png01.png` (dioptimasi ke `/logo-humind-256.png` dan favicon).
- **Tone of Voice:** Empatis, tenang, transparan, faktual, dan bebas stigma medis. Tanpa rating bintang/ulasan publik atau janji penyembuhan berlebihan.
- **Palet Warna Terkunci (`frontend/tailwind.config.js`):**
  - `cobalt` (`#1353B4`) — warna utama Hero, band Panic Grounding, Footer, dan aksen aksi.
  - `lime` / teal tenang (`#4ED7C7`) — aksen penekanan di atas latar Cobalt.
  - `ink` (`#0B1B35`) — teks utama & tombol primer di atas latar terang.
  - `surface` (`#F4F7FC`) — latar lembut kartu dan panel sekunder.
- **Tipografi:** `Bricolage Grotesque` (`h1, h2`) + `Plus Jakarta Sans` (`h3, h4` & body).
- **Ikon & Visual:** `@phosphor-icons/react` (tanpa emoji mentah OS), kartu sudut membulat (`rounded-[28px]–[36px]`), ilustrasi editorial bernuansa Cobalt/Teal yang menyatu tanpa kotak kaku.

---

## 3. Aktor Sistem

| Aktor | Peran & Hak Akses Utama |
| :--- | :--- |
| **Pengunjung (Guest)** | Mengakses Landing Page, Tentang Kami, Direktori Psikolog, **Daily Mood Tracker** (lokal), **Latihan Napas 60 Detik**, dan Hotline Darurat. |
| **Mahasiswa / Klien (Login)** | Mengatur Mode Anonim/Alias, memilih layanan & slot kosong psikolog, menyetujui *Informed Consent*, membayar, mengikuti sesi, mengelola sisa kuota di **Jadwal Saya**, dan menerima rangkuman pasca-sesi. |
| **Psikolog Mitra (SIPP Aktif)** | Masuk lewat akun kurasi admin di `/login` ke **Portal Praktisi (`/psychologist/*`)**: mengelola profil faktual & masa berlaku SIPP, membuka slot praktik rutin (`psychologist_schedules`), menjalankan sesi `50 menit` (melihat alias bila anonim), menyimpan **Catatan Klinis Privat** terpisah dari rangkuman klien, memicu kartu darurat (2 langkah), menandai `no_show`, mengajukan tiket ke admin, serta memantau saldo & mengajukan pencairan *on-demand*. |
| **Administrator** | Memverifikasi legalitas SIPP psikolog sebelum tayang, mengelola master spesialisasi & paket tarif terstandar. |

---

## 4. Ruang Lingkup Rilis (Phasing)

### Fase 1 — Core MVP (Web-First, Mobile-Responsive, PWA-Ready)
1. Autentikasi & Mode Curhat Anonim (Alias + modal *Kampus Mitra Segera Hadir*).
2. Halaman Tentang Humind (`/about`) & Landing Page editorial.
3. Direktori Psikolog Berizin SIPP (filter 6 spesialisasi, info faktual tanpa rating publik).
4. Kalkulator Layanan Dinamis + Pemilih Tanggal & Slot Jam Psikolog (`50 menit`, buffer `15 menit`, lead time `2 jam`, kunci slot `15 menit`).
5. Pembayaran QRIS & Virtual Account via webhook (status `pending_payment` → `paid`).
6. Ruang Telekonseling Terpadu (`Chat`, `Voice Call`, `Video Call` — durasi `50 menit`, countdown sinkron, enkripsi).
7. Rangkuman Pasca-Sesi (*Post-Session Summary*) oleh psikolog.
8. SOP Krisis Darurat & Hotline (SEJIWA `119 ext 8`, LISA, Yayasan Pulih, `112`).
9. **Panic Grounding / Box Breathing `60 detik`** (tanpa login).
10. **Daily Mood Tracker** (tanpa login untuk penyimpanan lokal; sinkron ke `mood_logs` saat login).
11. **Portal Praktisi Psikolog (`/psychologist/*`)** — terpisah dari layout klien (`MainLayout`), mencakup Ringkasan, Sesi & Ruang Telekonseling `50 menit` (panel *resizable*, chat *minimizable*, pratinjau kamera/mic lokal gaya Zoom), Jadwal Praktik, Rangkuman & **Catatan Klinis Privat**, Pendapatan & Pencairan *on-demand*, Profil & Masa Berlaku SIPP, serta Hubungi Tim Admin (tiket).

### Fase 2 — Retensi & Ekspansi
1. **Humind Buddy** (AI First-Listener & smart matcher dengan guardrail krisis).
2. **Humind for Campus** (B2B2C / SSO kampus, subsidi kuota, analitik agregat anonim).
3. Aplikasi Mobile Native (**React Native / Expo**) dengan *push notification* pengingat sesi.
4. Artikel edukasi ringkas & audio relaksasi.

---

## 5. Spesifikasi Fungsional Fase 1

### 5.1. Autentikasi, Route Guard & Mode Curhat Anonim
- **Registrasi & Login:** Email + kata sandi. Tersedia pilihan jalur **Mandiri (Aktif)** dan **Kampus Mitra (`Segera`)** yang menampilkan modal informasi kemitraan.
- **Route Guard:**
  - Halaman `/my-schedules` wajib login.
  - Aksi **Pilih Jadwal Sesi** saat belum login mengarahkan pengguna ke `/login`, lalu otomatis membuka kembali modal psikolog yang dipilih setelah berhasil masuk/daftar.
- **Pemisahan Identitas:** `legal_full_name`, `email`, dan `phone_number` disimpan untuk administrasi & kepatuhan hukum. Jika `identity_mode = 'anonymous'`, sistem menyimpan snapshot `alias_name` ke `client_display_name` sehingga antarmuka psikolog tidak menerima identitas asli klien.
- **Validasi Alias:** Ditolak bila mengandung kata tidak pantas/SARA (blacklist).

### 5.2. Direktori Psikolog Berlisensi (SIPP)
- **Wajib SIPP Aktif:** Profil tanpa nomor SIPP terverifikasi tidak ditampilkan di publik.
- **Penyajian Faktual & Etika Profesi:** Kartu psikolog menampilkan foto non-medis profesional, nama lengkap dengan gelar seragam (`M.Psi., Psikolog`), badge SIPP, lama praktik, bahasa, pendekatan terapi (mis. CBT, ACT, Humanistik), tag 6 spesialisasi, metode yang didukung (`Chat` / `Voice` / `Video`), dan slot terdekat dinamis.
- **Tanpa Rating & Ulasan Publik:** Penilaian bintang/ulasan klien **tidak ditampilkan di direktori publik** sambil menunggu validasi final Kode Etik Psikologi bersama praktisi / HIMPSI.
- **Pemisahan Tarif:** Profil psikolog tidak menentukan tarif masing-masing. Semua harga mengacu pada paket terstandar di kalkulator layanan.
- **Empty State:** Jika filter/pencarian kosong, tampilkan pesan ramah dan tombol reset filter.

### 5.3. Kalkulator Layanan Dinamis & Penjadwalan Slot
1. **Aturan Kepemilikan Jadwal:**
   - **Psikolog** menetapkan ketersediaan rutin mingguan (`psychologist_schedules`: `day_of_week` `1–7`, `start_time`, `end_time`, `is_active`).
   - **Klien** hanya memilih **tanggal & salah satu slot jam kosong** milik psikolog tersebut (tidak dapat meminta jam bebas di luar jadwal praktik).
2. **Aturan Waktu (Terkunci oleh Sistem):**
   - **Durasi sesi konseling:** Tetap **`50 menit`** (mis. `14.00 - 14.50`, `19.30 - 20.20` WIB). *(Berbeda dari latihan pernapasan Box Breathing yang berdurasi `60 detik`.)*
   - **Jeda antar-sesi (*buffer time*):** Minimal **`15 menit`**.
   - **Batas waktu pemesanan (*lead time*):** Maksimal **`2 jam`** sebelum slot dimulai.
   - **Kunci slot sementara (*slot hold*):** **`15 menit`** saat klien melanjutkan ke pembayaran; otomatis lepas jika kedaluwarsa.
   - **Pencegahan jadwal ganda:** Constraint basis data `UNIQUE (psychologist_id, scheduled_date, start_time)`.
3. **Konfigurasi Paket & Tarif Terstandar (`counseling_packages`):**
   *Catatan: Nominal berikut adalah estimasi awal sebelum finalisasi model finansial Humind.*

   | Metode | Durasi Tetap | 1 Sesi (0%) | 2 Sesi (Hemat 10%) | 4 Sesi (Hemat 20%) |
   | :--- | :---: | :---: | :---: | :---: |
   | **Chat** | `50 menit` | Rp50.000 | Rp90.000 | Rp160.000 |
   | **Voice Call** | `50 menit` | Rp80.000 | Rp144.000 | Rp256.000 |
   | **Video Call** | `50 menit` | Rp100.000 | Rp180.000 | Rp320.000 |

4. **Multi-Sesi (Manajemen Kuota):** Untuk paket `2` atau `4` sesi, **Sesi 1** dijadwalkan saat booking; sisa kuota (`remaining_sessions`) disimpan di akun klien dan dijadwalkan menyusul lewat **Jadwal Saya**.
5. **Persetujuan Wajib (*Informed Consent*):** Sebelum mengonfirmasi slot, klien wajib mencentang persetujuan bahwa layanan bersifat konseling psikologis non-medis (bukan IGD/psikiatri) dan tunduk pada kode etik serta batas kerahasiaan.
6. **Status Slot pada UI:** `Tersedia` (dapat dipilih), `Terisi` (nonaktif), `<2j` (melewati batas pesan, nonaktif), serta pesan ramah bila tanggal sedang libur/penuh.

### 5.4. Pembayaran (QRIS & Virtual Account)
- **Metode MVP:** QRIS Dinamis dan Virtual Account (BCA, Mandiri, BRI, BNI).
- **Batas Bayar:** `15 menit` selaras dengan `lock_expires_at` pada slot sesi.
- **Konfirmasi Otomatis:** Status order berubah menjadi `paid` hanya melalui callback webhook valid dari payment gateway (adopsi *Payment Adapter Interface* agar vendor mudah diganti).
- **Pembatalan & Refund:** Pembatalan oleh klien maks. `6 jam` sebelum sesi (`[TBD: biaya admin]`); pembatalan darurat oleh psikolog berhak *reschedule* penuh atau *refund* 100%.

### 5.5. Ruang Telekonseling Terpadu (`50 menit`)
- **Akses Ruang:** Dibuka mulai `5 menit` sebelum jadwal sesi dimulai.
- **Multi-Moda:** `Video Call`, `Voice Call` (avatar tenang bila kamera mati/anonim), dan *side-panel* `Chat` terenkripsi.
- **Timer & Penutupan:** Hitung mundur `50 menit` sinkron. Pengingat lembut muncul pada **menit ke-40** (`10 menit` tersisa) dan **menit ke-45** (`5 menit` tersisa). Sesi otomatis berakhir di **menit ke-50** (`completed`).
- **Kendala Koneksi & No-Show:** Klien/psikolog dapat masuk ulang selama durasi `50 menit` belum habis; video otomatis turun ke audio saat sinyal lemah. Jika psikolog belum hadir dalam `15 menit` pertama, klien berhak *reschedule* atau *refund*.
- **Rangkuman Pasca-Sesi:** Psikolog mencatat ringkasan singkat terstruktur (`key_takeaways`, `action_plan`, `coping_homework`, `recommended_follow_up`) di `session_summaries` agar klien memiliki panduan nyata setelah sesi.

### 5.6. SOP Krisis Darurat & Hotline
- **Bukan Layanan IGD:** Humind bukan fasilitas gawat darurat psikiatri. Pengecualian kerahasiaan berlaku bila terdapat ancaman nyata terhadap keselamatan nyawa.
- **Akses Persisten Tanpa Login:** Tombol **Darurat 119** tersedia di Hero kiri bawah dan daftar hotline lengkap di Footer serta di dalam ruang konseling:
  - **SEJIWA (Kemenkes RI):** `119 ext 8` (24 jam, bebas pulsa)
  - **LISA Suicide Prevention Helpline:** `0811-3815-472` (24/7, ID & EN)
  - **Yayasan Pulih:** `0811-8436-633`
  - **Kedaruratan Nasional:** `112`
- **Eskalasi Dalam Sesi:** Saat terdeteksi indikasi krisis akut (`is_crisis_alert = true`), psikolog dapat mengirim kartu rujukan darurat interaktif dan mengarahkan klien ke IGD terdekat.

### 5.7. Self-Care Gratis Tanpa Login
- **Panic Grounding / Box Breathing `60 detik` (`/wellness/grounding`):**
  - Tanpa login, timer deterministik `0–60 detik`, animasi lembut, latar tenang Cobalt `#1353B4`.
  - Tautan lanjutan pasca-latihan ke Daily Mood Tracker, Direktori Psikolog, atau Hotline Darurat.
- **Daily Mood Tracker (`/wellness`):**
  - Check-in `< 15 detik` dengan skala `1–5` (ikon Phosphor, tanpa emoji mentah OS), maks. `3` tag pemicu mahasiswa, dan catatan singkat opsional.
  - Tanpa login disimpan di `localStorage` (`humind_mood_logs_v1`); saat backend siap dapat disinkronkan ke tabel `mood_logs`.

### 5.8. Portal Praktisi Psikolog (`/psychologist/*`)
1. **Onboarding & Autentikasi (Opsi A — Kurasi Admin):**
   - Calon psikolog diverifikasi SIPP-nya di luar aplikasi; admin membuat akun `profiles` (`role = 'psychologist'`) dan mengirim tautan aktivasi kata sandi.
   - Menggunakan 1 halaman `/login` yang sama; pasca-login sistem mengarahkan otomatis berdasarkan `role` (`psychologist` → `/psychologist`, `client` → `/psychologists`). Route guard `RequireRole` mengisolasi akses antar-peran.
2. **Status Verifikasi & Masa Berlaku SIPP:**
   - Memisahkan `verification_status` milik **admin** (`pending`, `verified`, `expired`, `suspended`) dari toggle ketersediaan `is_active` milik **psikolog** (`Menerima Klien` / `Sedang Jeda`).
   - Profil tayang di direktori publik hanya bila `verification_status = 'verified'`, `is_active = true`, dan memiliki ≥ 1 slot aktif.
   - Kolom `sipp_expires_at` memicu pengingat perpanjangan pada **H-60 / H-30 hari**; saat `expired`, profil otomatis disembunyikan dari publik namun psikolog tetap dapat login untuk mengajukan pembaruan.
3. **Ruang Sesi `50 menit` Sisi Psikolog (`/psychologist/room/:sessionId`):**
   - Tampilan fokus tanpa sidebar dengan panel kiri (Video/Voice + Chat) dan kanan (Catatan Privat / Konteks & Riwayat) yang dapat **digeser lebarnya (*resizable*)** dan **ruang pesan yang dapat diperkecil (*minimizable*)** dengan badge `+N` & notifikasi pesan masuk.
   - Kontrol perangkat lokal (`getUserMedia`): pratinjau kamera, indikator level mikrofon real-time, *Mirror*, resolusi `SD 480p` / `HD 720p` / `FHD 1080p`, *Cahaya Lembut*, *Touch-Up*, *Redam Bising*, dan *Hapus Gema*. *(Koneksi 2 arah memakai WebRTC LiveKit/Agora saat integrasi backend.)*
   - Tombol **Kirim Kartu Krisis** menggunakan konfirmasi 2 langkah dan **tidak memutus sesi otomatis**. Psikolog dapat menandai klien **`no_show`** setelah menunggu `15–20 menit` + mengirim pesan pengingat.
   - Panel **Konteks & Riwayat** menampilkan ringkasan sesi sebelumnya milik klien yang sama untuk kesinambungan paket multi-sesi.
4. **Pemisahan Catatan Klinis Privat vs Rangkuman Klien:**
   - **Rangkuman Pasca-Sesi (`session_summaries`):** Dibagikan ke klien dengan bahasa suportif tanpa label diagnosis medis.
   - **Catatan Klinis Privat (`private_clinical_notes`):** Terenkripsi *at rest*, hanya dapat diakses psikolog terkait (*tingkat risiko*, *observasi klinis*, *hipotesis/intervensi*, *fokus sesi berikutnya*), dan **tidak pernah tampil ke akun klien**.
5. **Hubungi Tim Admin (`/psychologist/support`):**
   - Portal tiket terstruktur (`ADM-YYYYMM-XXX`) untuk *Pembaruan SIPP/Gelar*, *Izin/Reschedule Darurat*, *Kendala Teknis*, *Bagi Hasil & Pencairan*, dan *Lainnya*, dilengkapi kontak resmi email/WhatsApp operasional mitra.
6. **Pendapatan & Pencairan *On-Demand* (`/psychologist/earnings`):**
   - Dihitung per sesi selesai dari **harga bersih paket setelah diskon bundling** (usulan awal `80%` psikolog / `20%` platform — `OQ-10` TBD).
   - Psikolog bebas menekan **Ajukan Pencairan** kapan saja saat saldo siap cair ≥ `Rp100.000` (status `requested` → `processing` → `paid_out`, diproses manual tim finance 1–2 hari kerja di MVP Fase 1).

---

## 6. Kebutuhan Non-Fungsional (NFR)

- **Keamanan & Privasi:** HTTPS/TLS 1.3, WSS untuk chat, WebRTC DTLS-SRTP untuk audio/video, enkripsi *at rest* (AES-256) untuk data sensitif, Row-Level Security (RLS) di PostgreSQL/Supabase, serta pemisahan ketat `legal_full_name` dan `alias_name`.
- **Performa:** FCP < 1.8 dtk, LCP < 2.5 dtk (bundle frontend di-split dengan `React.lazy` & `manualChunks`), latensi chat < 300 ms.
- **Responsivitas:** Proporsional di mobile (`360px+`), tablet (`768px+`), dan desktop (`1280px+`).
- **Aksesibilitas & Calm Ergonomics:** Menghormati `prefers-reduced-motion`, kontras minimum WCAG AA (`4.5:1`), navigasi keyboard + fokus terlihat.

---

## 7. Arsitektur & Kontrak API Awal (Proposed)

- **Frontend:** React + Vite + Tailwind CSS + Motion + Phosphor Icons + `@fontsource`.
- **Backend & Database:** REST API (headless JSON, JWT `Bearer`), PostgreSQL 15+ (Supabase), WebSocket / WebRTC (LiveKit atau Agora), *Payment Adapter* (Midtrans / Xendit / Tripay).

| Method | Endpoint | Deskripsi | Akses |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Daftar akun (termasuk opsi alias anonim) | Publik |
| `POST` | `/api/v1/auth/login` | Login & penerbitan JWT | Publik |
| `GET` | `/api/v1/counseling/packages` | Daftar paket `50 menit` (Chat/Voice/Video, `1/2/4` sesi, diskon) | Publik |
| `GET` | `/api/v1/psychologists` | Direktori psikolog SIPP + filter spesialisasi | Publik |
| `GET` | `/api/v1/psychologists/:id/slots` | Slot jadwal tersedia per tanggal berdasarkan `psychologist_schedules` | Publik / Klien |
| `PUT` | `/api/v1/psychologist/schedules` | Psikolog mengatur slot praktik rutin mingguan miliknya | Psikolog |
| `POST` | `/api/v1/bookings/order` | Membuat order paket, menyimpan *Informed Consent*, mengunci slot `15 menit` | Klien |
| `POST` | `/api/v1/bookings/schedule-next` | Menjadwalkan sisa kuota dari paket multi-sesi (`2`/`4`) | Klien |
| `POST` | `/api/v1/payments/charge` | Membuat tagihan QRIS / Virtual Account | Klien |
| `POST` | `/api/v1/payments/webhook` | Callback status pembayaran dari Payment Gateway | Service |
| `GET` | `/api/v1/counseling/:id/messages` | Riwayat pesan terenkripsi sesi terkait | Klien / Psikolog |
| `POST` / `GET` | `/api/v1/counseling/:id/summary` | Simpan & baca rangkuman pasca-sesi (dibagikan ke klien) | Psikolog / Klien |
| `PUT` / `GET` | `/api/v1/counseling/:id/private-note` | Simpan & baca catatan klinis privat (hanya psikolog terkait) | Psikolog |
| `PATCH` | `/api/v1/counseling/:id/no-show` | Menandai sesi `no_show` setelah batas tunggu 15–20 menit | Psikolog |
| `GET` / `PUT` | `/api/v1/psychologist/profile` | Baca & ubah profil faktual serta toggle `is_active` | Psikolog |
| `GET` / `POST` | `/api/v1/psychologist/support-tickets` | Daftar & buat tiket koordinasi ke admin (`ADM-YYYYMM-XXX`) | Psikolog |
| `GET` | `/api/v1/psychologist/earnings` | Saldo siap cair, estimasi terjadwal, dan rincian per sesi | Psikolog |
| `GET` / `POST` | `/api/v1/psychologist/payouts` | Riwayat & pengajuan pencairan *on-demand* (`PAY-YYYYMM-XXX`) | Psikolog |
| `POST` / `GET` | `/api/v1/wellness/mood` | Simpan & baca riwayat mood (`mood_logs`) | Klien |

---

## 8. Pembagian Tim & RACI Ringkas

| Anggota | Peran | Cakupan Utama |
| :--- | :--- | :--- |
| **Rozin** | PM & FE Visual | Roadmap, sistem desain, UI slicing, landing & direktori |
| **Alif** | FE Logic & UX | Integrasi API, state, validasi form, responsivitas |
| **Atta** | BE Lead & API | Auth, endpoint booking/slot, integrasi payment gateway |
| **Laerra** | BE & Database | ERD, migrasi Supabase + RLS, real-time chat & enkripsi |
| **Fadiyah** | Research & QA | Riset kebutuhan mahasiswa, kurasi konten, manual test cases |

| Modul | Rozin | Alif | Atta | Laerra | Fadiyah |
| :--- | :---: | :---: | :---: | :---: | :---: |
| PRD, Brand & Design System | **A/R** | C | I | I | C |
| Auth, Mode Anonim & Booking UI | C | **A/R** | C | I | C |
| API, Slot Engine & Payment | C | C | **A/R** | C | I |
| Skema DB, RLS & Realtime Chat | I | C | C | **A/R** | C |
| Riset, Etika HIMPSI & QA | C | C | C | C | **A/R** |

---

## 9. Log Keputusan (Decisions Log)

| ID | Topik | Keputusan | Status |
| :--- | :--- | :--- | :---: |
| **OQ-01** | Brand & Palet | Nama resmi **Humind**; Cobalt `#1353B4`, Teal `#4ED7C7`, Ink `#0B1B35`, Surface `#F4F7FC`; `Bricolage Grotesque` + `Plus Jakarta Sans`. | **LOCKED** |
| **OQ-02** | Durasi Sesi | Sesi konseling dikunci **`50 menit`** (buffer `15 menit`, lead time `2 jam`). Latihan napas tetap **`60 detik`**. | **LOCKED** |
| **OQ-03** | Kepemilikan Jadwal | **Psikolog** membuka slot praktik rutin; **klien** memilih tanggal & slot kosong yang tersedia. | **LOCKED** |
| **OQ-04** | Tarif & Paket | Dipisahkan dari profil psikolog; memakai kalkulator dinamis terstandar (`Chat`/`Voice`/`Video`, `1/2/4` sesi, diskon `0%/10%/20%`). | **LOCKED** |
| **OQ-05** | Etika & Rating | Tanpa rating bintang/ulasan publik; wajib badge SIPP, info faktual, batasan non-medis, dan centang *Informed Consent*. | **LOCKED** |
| **OQ-06** | Tanpa Kuesioner | Formulir pra-konseling ditiadakan; cukup pilih identitas (Asli/Alias) + *Informed Consent*. | **LOCKED** |
| **OQ-07** | Self-Care Gratis | Box Breathing `60 detik` & Daily Mood Tracker dapat dipakai tanpa login. | **LOCKED** |
| **OQ-08** | Humind Buddy (AI) | Dijadwalkan ke **Fase 2** agar MVP Fase 1 fokus pada alur konseling inti. | **LOCKED** |
| **OQ-09** | Payment & Chat Vendor | Memakai *adapter pattern*; vendor final ditentukan saat implementasi backend. | **DEFERRED** |
| **OQ-10** | Bagi Hasil & Tarif Final | Nominal Rp50k/80k/100k & skema revenue share (usulan awal 80/20 dari harga bersih per sesi pasca diskon) menunggu finalisasi bisnis. UI ledger sudah siap. | **TBD** |
| **OQ-11** | Onboarding & SIPP Praktisi | MVP memakai kurasi tertutup admin (Opsi A), pemisahan `verification_status` vs `is_active`, serta pelacakan `sipp_expires_at` (pengingat H-60 & auto-hide saat `expired`). | **LOCKED** |
| **OQ-12** | Catatan Klinis Privat | Dipisahkan dari `session_summaries` melalui `private_clinical_notes` (terenkripsi, hanya psikolog, tidak pernah tampil ke klien) sejak MVP Fase 1. | **LOCKED** |
| **OQ-13** | Model Pencairan (*Payout*) | Psikolog bebas **Ajukan Pencairan** kapan saja (*on-demand*, min. `Rp100.000`) dengan verifikasi & transfer manual admin 1–2 hari kerja di MVP Fase 1. | **LOCKED** |

---

## 10. Metrik Keberhasilan & Uji Penerimaan (MVP)

- **Zero Double-Booking:** `0` bentrok slot untuk psikolog, tanggal, dan jam yang sama.
- **Alur Kritis Lulus Uji:** Guest → Mood/Grounding (tanpa login) · Auth Guard Booking → Pilih Layanan (`50 menit` + bundling) → Pilih Slot Psikolog → *Informed Consent* → Pembayaran Webhook → Ruang Sesi → Rangkuman Pasca-Sesi.
- **Tingkat Penyelesaian Booking:** Target ≥ 75% dari pemilihan slot hingga konfirmasi pembayaran.
- **Reliabilitas Chat:** ≥ 99.9% pesan terkirim sukses dalam sesi aktif.
