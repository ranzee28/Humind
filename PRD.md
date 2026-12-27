# Product Requirements Document (PRD) — Humind

> **Single Source of Truth (SSOT)** untuk tim Humind (Rozin, Alif, Atta, Laerra, Fadiyah).

| Atribut | Keterangan |
| :--- | :--- |
| **Produk** | **Humind** (*Human – Mind*) |
| **Versi Dokumen** | **v2.0.0** |
| **Diperbarui** | 27 Desember 2026 |
| **Status** | Approved Baseline (Selaras dengan Frontend Klien, Portal Praktisi `/psychologist/*`, Admin Panel `/admin/*`, dan [database_skema.md](database_skema.md) v2.0.0) |
| **Target Pengguna** | Mahasiswa & Dewasa Muda (18–26 tahun), **Konselor Sebaya**, **Psikolog**, dan **Administrator** |
| **Platform** | **Fase 1:** Web App Mobile-First Responsive (PWA-Ready) · **Fase 2:** Mobile App (React Native / Expo) |
| **Mitra & Rujukan** | Partner teknologi: **VRASMEDIA IT** (`vrasmedia.com`) · Rujukan etika internal: **Kode Etik Psikologi HIMPSI** |

---

## Ringkasan Perubahan (v1.6.0 → v2.0.0)
- **Dua jalur layanan:** Menambahkan jalur **Konselor Sebaya** (pendampingan ringan, tanpa info izin/tahun praktik di UI klien) mendampingi **Psikolog** (2 tier pengalaman: `0–4 tahun` & `5+ tahun`).
- **Panduan Pilih Layanan (`/konseling/panduan`):** Kuis interaktif 4 pertanyaan (`< 1 menit`, tanpa skor/diagnosis) untuk merekomendasikan Konselor Sebaya atau Psikolog.
- **Tarif flat lintas metode & diskon baru:** Harga sama untuk `Chat`, `Voice`, maupun `Video` (`Rp59.000` / `Rp179.000` / `Rp249.000`), diskon bundling **`0% / 10% / 15%`**, bagi hasil seragam **`70% Mitra / 30% Platform`** (+ catatan PPh 21 `2,5%` efektif PMK 168/2023 untuk Psikolog).
- **Inventori Pra-Sesi DASS-21 (`/persiapan-sesi/:sessionId`):** Khusus sesi **Psikolog**; skor & label keparahan **tidak pernah ditampilkan ke klien**, hanya tampil di Portal Psikolog + fitur **Unduh PDF** berlogo Humind.
- **Rating & Ulasan Klien (Inisial Saja):** Ditampilkan di halaman profil praktisi (`/psikolog/:slug`, `/konselor/:slug`), dapat ditulis & diedit pasca-sesi dari `/my-schedules`.
- **Pendekatan Praktisi Terstruktur:** `8` pendekatan baku untuk Psikolog dan `4` pendekatan untuk Konselor Sebaya (`multi-select` maks. 3) + popup penjelasan awam (`?`); upload foto profil mandiri di Portal Praktisi; pilihan bahasa `ID/EN` dihapus dari UI.
- **Alur Pembayaran 3 Halaman (Midtrans QRIS):** `/pembayaran/ringkasan` → `/pembayaran/metode` → `/pembayaran/qris` (sementara QRIS *only*).
- **Rute URL rapi & Self-Care baru:** `/konseling`, `/psikolog/:slug`, `/konselor/:slug`, `/self-care/mood-tracker` (5 karakter vektor + slider GSAP), `/self-care/latihan-napas` (3 teknik napas + tracer GSAP).
- **Login siap production:** Menghapus switcher `Kampus Mitra (Segera)` & tombol demo di `/login`.
- **Admin Panel (`/admin/*`)** & penyederhanaan halaman Pendapatan Portal Praktisi (2 kartu: `Saldo Siap Cair` & `Total Sudah Dicairkan`).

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
- **Bahasa Manusia & Bebas Stigma:** Pencarian memakai 6 kategori isu nyata mahasiswa. Copywriting sisi klien menghindari istilah kaku (*Psikolog Klinis*, *berlisensi*, *HIMPSI*) dan fokus pada pengalaman yang hangat dan mudah dipahami.
- **Dua Jalur Layanan Sesuai Kebutuhan:** **Konselor Sebaya** untuk cerita ringan & pemetaan awal yang terjangkau, serta **Psikolog** (`0–4 thn` / `5+ thn`) untuk pendampingan lebih mendalam.
- **Panduan Pilih Layanan (`< 1 menit`):** Kuis 4 pertanyaan di `/konseling/panduan` membantu mahasiswa memilih jalur yang pas tanpa merasa diuji atau didiagnosis.
- **Mode Curhat Anonim:** Identitas legal terpisah dari identitas ruang konseling; praktisi hanya melihat nama alias bila mode anonim aktif.
- **Tarif Flat Transparan & Jadwal Berbasis Slot:** Durasi sesi tetap **`50 menit`**, harga **sama untuk Chat, Voice, atau Video**, dengan diskon bundling **`10%` (2 sesi)** dan **`15%` (4 sesi)**.
- **DASS-21 Pra-Sesi Privat (Khusus Psikolog):** Membantu psikolog memahami kondisi awal klien sebelum sesi tanpa memicu *self-diagnosis* di sisi klien.
- **Self-Care Gratis Tanpa Login:** **Daily Mood Tracker** dan **Latihan Napas** (3 teknik relaksasi) langsung bisa dipakai tanpa akun.

---

## 2. Identitas Brand & Sistem Desain (Locked)

- **Nama Brand:** **Humind** (wordmark gradasi `#2c84ea` → `#2fb9ab` di latar terang; putih di latar Cobalt).
- **Logo:** `humind_logo-png01.png` (dioptimasi ke `/logo-humind-256.png` dan favicon).
- **Tone of Voice:** Empatis, tenang, ringan, transparan, dan bebas jargon medis.
  - Copy publik klien menggunakan sebutan **`Konselor Sebaya`** dan **`Psikolog`** (tanpa klaim kesembuhan berlebihan maupun istilah *Psikolog Klinis / berlisensi / HIMPSI* pada teks pemasaran).
  - Halaman Tentang Humind (`/about`) memakai ilustrasi vektor *line-art* ringan (`AboutConversationVector`).
- **Palet Warna Terkunci (`frontend/tailwind.config.js`):**
  - `cobalt` (`#1353B4`) — warna utama Hero, band Latihan Napas, Footer, dan aksen aksi.
  - `lime` / teal tenang (`#4ED7C7`) — aksen penekanan di atas latar Cobalt.
  - `ink` (`#0B1B35`) — teks utama & tombol primer di atas latar terang.
  - `surface` (`#F4F7FC`) — latar lembut kartu dan panel sekunder.
- **Palet Karakter Mood (`MoodFaceSvg`):** `Berat` (`#EE4B1B`), `Lelah` (`#F58220`), `Netral` (`#FBB017`), `Baik` (`#0B84F3`), `Segar` (`#1A7D2E`).
- **Tipografi:** `Bricolage Grotesque` (`h1, h2`) + `Plus Jakarta Sans` (`h3, h4` & body).
- **Ikon & Gerak:** `@phosphor-icons/react` (tanpa emoji mentah OS), `motion`, dan `gsap` (untuk tracer napas, progres `#cara-mulai`, dan karakter mood).

---

## 3. Aktor Sistem

| Aktor | Peran & Hak Akses Utama |
| :--- | :--- |
| **Pengunjung (Guest)** | Mengakses Landing Page (`/`), Tentang Humind (`/about`), Alur 4 Langkah (`/#cara-mulai`), Direktori Konseling (`/konseling`, `/psikolog`, `/konselor`), Panduan 4 Pertanyaan (`/konseling/panduan`), Profil Praktisi, **Daily Mood Tracker** (lokal), **Latihan Napas**, dan Hotline Darurat. |
| **Mahasiswa / Klien (Login)** | Mengelola identitas & Mode Anonim/Alias serta Kontak Darurat di `/account`, memilih layanan & slot kosong praktisi, menyetujui *Informed Consent*, membayar via Midtrans **QRIS**, mengisi **DASS-21 pra-sesi** (khusus sesi Psikolog), mengikuti sesi, mengelola sisa kuota & menulis/mengedit **ulasan** pasca-sesi di `/my-schedules`, serta menerima rangkuman pasca-sesi. |
| **Konselor Sebaya (Portal Praktisi)** | Masuk lewat akun kurasi admin di `/login` ke `/psychologist/*` (tampilan disesuaikan untuk `provider_type = 'counselor'`): mengelola profil & 4 pendekatan konseling (tanpa info izin/SIPP & tanpa DASS-21), foto profil, jadwal praktik, menjalankan sesi `50 menit`, rangkuman & catatan privat, tiket admin, serta pendapatan & pencairan *on-demand* (`70/30`). |
| **Psikolog (Portal Praktisi)** | Masuk lewat akun kurasi admin di `/login` ke `/psychologist/*`: mengelola profil, 8 pendekatan psikologi, tier pengalaman (`0–4` / `5+` tahun), foto profil, nomor izin dinamis (`SIPPK` / `SILP` / `STR`) & masa berlaku, membaca hasil **DASS-21 privat** + **Unduh PDF** berlogo Humind, jadwal praktik, sesi `50 menit`, catatan klinis privat, kartu darurat (2 langkah), `no_show`, tiket admin, serta pendapatan & pencairan *on-demand* (`70/30`, bruto sebelum PPh 21 `2,5%`). |
| **Administrator (`/admin/*`)** | Mengakses Admin Panel untuk mengelola Dashboard ringkasan, Users, Psychologists & verifikasi izin, Schedules, Transactions, Reports, dan Settings. |

---

## 4. Ruang Lingkup Rilis (Phasing)

### Fase 1 — Core MVP (Web-First, Mobile-Responsive, PWA-Ready)
1. **Autentikasi siap production (`/login`, `/register`):** Email + kata sandi dengan opsi anonim/alias saat registrasi (tanpa switcher *Kampus Mitra* dan tanpa tombol demo di UI).
2. **Landing Page & Tentang Humind (`/`, `/about`):** Hero dengan CTA `Mood Tracker`, manifesto `Rp59rb`, bagian **Alur Konseling 4 Langkah (`#cara-mulai`)** dengan *GSAP progress rail* & 4 ilustrasi vektor, FAQ terstruktur (`/#faq`), serta footer ringkas (penafian medis 1 baris + hotline darurat kompak).
3. **Panduan Pilih Layanan (`/konseling/panduan`):** 4 pertanyaan reflektif dengan rekomendasi langsung ke Konselor Sebaya atau Psikolog.
4. **Direktori & Halaman Profil Praktisi:** `/konseling`, `/psikolog`, `/psikolog/:slug`, `/konselor`, `/konselor/:slug` lengkap dengan 6 filter spesialisasi, pendekatan + popup `?`, dan **ulasan klien (inisial saja)**.
5. **Kalkulator Tarif Flat & Slot Engine:** `50 menit`, buffer `15 menit`, lead time `2 jam`, kunci slot `15 menit`.
6. **Checkout 3 Halaman (Midtrans QRIS):** `/pembayaran/ringkasan` → `/pembayaran/metode` (loading *Memproses Pembayaran*) → `/pembayaran/qris`.
7. **Inventori Pra-Sesi DASS-21 (`/persiapan-sesi/:sessionId`):** Khusus sesi Psikolog; hasil privat hanya di Portal Psikolog + unduh PDF berlogo Humind.
8. **Ruang Telekonseling `50 menit` & Pasca-Sesi:** Multi-moda (`Chat`, `Voice`, `Video`), rangkuman pasca-sesi, catatan klinis privat, serta **tulis/edit ulasan klien** di `/my-schedules`.
9. **Akun Klien (`/account`):** Tab *Identitas & Privasi*, *Kontak Darurat*, *Riwayat Pembayaran*, dan *Mood Tracker Akun* (sinkron dengan karakter vektor `MoodFaceSvg`).
10. **Self-Care Gratis Tanpa Login:** `/self-care/mood-tracker` & `/self-care/latihan-napas`.
11. **Portal Praktisi (`/psychologist/*`):** Digunakan bersama oleh Psikolog & Konselor Sebaya dengan tampilan adaptif sesuai `provider_type`.
12. **Admin Panel (`/admin/*`):** Dashboard, Users, Psychologists, Schedules, Transactions, Reports, Settings.

### Fase 2 — Retensi & Ekspansi
1. **Humind Buddy** (AI First-Listener & smart matcher dengan guardrail krisis).
2. **Humind for Campus** (B2B2C / SSO kampus, subsidi kuota, analitik agregat anonim).
3. Penambahan kanal pembayaran **Virtual Account** (BCA, Mandiri, BRI, BNI) & e-wallet pada *Payment Adapter*.
4. Aplikasi Mobile Native (**React Native / Expo**) dengan *push notification* pengingat sesi.
5. Artikel edukasi ringkas & audio relaksasi.

---

## 5. Spesifikasi Fungsional Fase 1

### 5.1. Autentikasi, Route Guard & Mode Curhat Anonim
- **Registrasi & Login (`/login`, `/register`):** Form email + kata sandi siap *production* (tanpa switcher *Kampus Mitra* dan tanpa tombol demo). Saat registrasi tersedia toggle **Mode Anonim** + saran nama alias tenang.
- **Redirect Berbasis Peran (`RequireRole`):**
  - `admin` → `/admin`
  - `psychologist` (termasuk Konselor Sebaya) → `/psychologist`
  - `client` → `/konseling` (atau kembali ke halaman/modal booking tertunda via `location.state.from`).
- **Route Guard Klien:** `/my-schedules`, `/account`, `/pembayaran/*`, dan `/persiapan-sesi/:sessionId` wajib login `client`.
- **Pemisahan Identitas:** `legal_full_name`, `email`, dan `phone_number` disimpan untuk administrasi & kepatuhan. Jika `identity_mode = 'anonymous'`, sistem menyimpan snapshot `alias_name` ke `client_display_name` sehingga ruang sesi dan antarmuka praktisi tidak menerima nama asli klien.
- **Validasi Alias:** Ditolak bila mengandung kata tidak pantas/SARA (blacklist).

### 5.2. Direktori, Panduan Pilih Layanan & Profil Praktisi
- **Dua Jalur Layanan:**
  - **Konselor Sebaya (`/konselor`, `/konselor/:slug`):** Pendampingan ringan, manajemen waktu/tugas, kebingungan karier, atau ruang cerita awal. **Tanpa** tampilan nomor izin/SIPP dan **tanpa** label tahun praktik di UI klien maupun portal. Menggunakan **4 pendekatan baku** (`SFBC`, `Motivational Interviewing`, `CBT Ringan / Psikoedukasi`, `Konseling Karier / Reflektif`).
  - **Psikolog (`/psikolog`, `/psikolog/:slug`):** Pendampingan mendalam dengan 2 tier pengalaman (`0–4 tahun` dan `5+ tahun`). Menampilkan nomor izin dinamis (mendukung `SIPPK`, `SILP`, `SIPP`, dan `STR` sesuai data praktisi) serta **8 pendekatan baku** (`CBT`, `ACT`, `Mindfulness-Based`, `Humanistik`, `Psikodinamika`, `DBT`, `Relasional`, `Eklektik / Integratif`).
- **Multi-Select Pendekatan & Popup `?`:** Praktisi dapat memilih maks. **`3` pendekatan** (plus opsi *Lainnya* input singkat) saat mengedit profil. Di sisi klien tersedia ikon tanda tanya kecil (`?`) yang membuka popup (`ApproachInfoModal`) berisi daftar pendekatan beserta penjelasan bahasa awam.
- **Tanpa Pilihan Bahasa `ID/EN`:** Field bahasa dihapus dari UI Portal Praktisi dan tampilan klien agar profil lebih ringkas.
- **Upload Foto Profil Mandiri:** Praktisi dapat mengunggah/mengganti foto profil sendiri dari Portal Praktisi.
- **Panduan Pilih Layanan (`/konseling/panduan`):** 4 pertanyaan reflektif (topik, dampak 2 minggu terakhir, dukungan yang dicari, kenyamanan awal) yang menghasilkan rekomendasi jalur Konselor Sebaya/Psikolog tanpa skor maupun label diagnosis.
- **Ulasan & Rating Klien (Inisial Saja):**
  - Halaman profil praktisi menampilkan daftar ulasan klien (dengan **inisial nama saja**, mis. `K.`, rating `1–5`, metode sesi, tanggal, komentar) dan modal *Lihat Semua*.
  - Setelah sesi `completed`, klien dapat menulis atau mengedit ulasannya di `/my-schedules` (terhubung ke profil praktisi terkait).
  - *Catatan validasi internal:* Penayangan rating/ulasan publik dapat diatur lewat flag `is_visible` selama proses tinjauan etika profesi akhir.
- **Pemisahan Tarif:** Praktisi tidak mengatur harga sendiri; seluruh tarif mengikuti tabel flat per tier & pengalaman.

### 5.3. Kalkulator Tarif Flat & Penjadwalan Slot
1. **Kepemilikan Jadwal:** Praktisi menetapkan ketersediaan rutin mingguan (`psychologist_schedules`: `day_of_week` `1–7`, `start_time`, `end_time`, `is_active`). Klien hanya memilih tanggal & slot kosong milik praktisi tersebut.
2. **Aturan Waktu (Terkunci Sistem):**
   - **Durasi sesi:** **`50 menit`** (mis. `14.00 - 14.50`, `19.30 - 20.20` WIB). *(Di UI kartu/modal tertulis ringkas `50 menit`.)*
   - **Buffer antar-sesi:** Minimal **`15 menit`**.
   - **Lead time booking:** Minimal **`2 jam`** sebelum slot dimulai.
   - **Kunci slot sementara (*slot hold*):** **`15 menit`** saat checkout (`lock_expires_at`).
   - **Pencegahan double-booking:** `UNIQUE (psychologist_id, scheduled_date, start_time)`.
3. **Konfigurasi Paket & Tarif Flat Final (`PROVIDER_TIER_PRICING`):**
   *Klien **bebas memilih metode `Chat`, `Voice`, atau `Video`** dengan tarif yang **sama persis**.*

   | Tier Layanan | 1 Sesi (0%) | 2 Sesi (Hemat 10%) | 4 Sesi (Hemat 15%) |
   | :--- | :---: | :---: | :---: |
   | **Konselor Sebaya** | **Rp59.000** | Rp106.200 *(Rp53.100/sesi)* | Rp200.600 *(Rp50.150/sesi)* |
   | **Psikolog (0–4 tahun)** | **Rp179.000** | Rp322.200 *(Rp161.100/sesi)* | Rp608.600 *(Rp152.150/sesi)* |
   | **Psikolog (5+ tahun)** | **Rp249.000** | Rp448.200 *(Rp224.100/sesi)* | Rp846.600 *(Rp211.650/sesi)* |

4. **Multi-Sesi (Manajemen Kuota):** Untuk paket `2` atau `4` sesi, Sesi 1 dijadwalkan saat booking; sisa kuota (`remaining_sessions`) disimpan dan dijadwalkan menyusul lewat `/my-schedules`.
5. **Persetujuan Wajib (*Informed Consent*):** Klien wajib mencentang persetujuan layanan non-medis & batas kerahasiaan sebelum masuk ke alur pembayaran.

### 5.4. Alur Pembayaran 3 Halaman (Midtrans QRIS)
1. **Ringkasan Sesi (`/pembayaran/ringkasan`):** Menampilkan praktisi, jadwal, metode, identitas (Asli/Alias), rincian harga & diskon bundling, serta countdown `15 menit` sesuai `lock_expires_at`.
2. **Pilih Pembayaran (`/pembayaran/metode`):** Sementara menyediakan **QRIS (Midtrans)** sebagai satu-satunya metode aktif. Klik tombol lanjut menampilkan transisi singkat *"Memproses Pembayaran"* sebelum membuka halaman QRIS.
3. **Pembayaran QRIS (`/pembayaran/qris`):** Menampilkan kode QRIS dinamis beserta batas waktu bayar. Konfirmasi `paid` di backend wajib melalui webhook Midtrans (*Payment Adapter Interface* disiapkan agar VA BCA/Mandiri/BRI/BNI mudah ditambahkan pada fase lanjutan).
4. **Pembatalan & Refund:** Pembatalan klien maks. `6 jam` sebelum sesi (`[TBD: biaya admin]`); pembatalan darurat oleh praktisi berhak *reschedule* penuh atau *refund* `100%`.

### 5.5. Inventori Pra-Sesi DASS-21 (Khusus Sesi Psikolog)
- **Halaman:** `/persiapan-sesi/:sessionId` (21 item dalam 3 langkah × 7 pernyataan, skala `0–3`).
- **Berlaku hanya untuk Psikolog:** Sesi bersama **Konselor Sebaya** menampilkan pemberitahuan ramah bahwa DASS-21 tidak diperlukan.
- **Kerahasiaan Skor (Wajib):** Setelah submit, klien **hanya melihat konfirmasi bahwa jawaban telah diteruskan** — **tanpa angka skor, tanpa subskala, dan tanpa label keparahan** (*Normal / Ringan / Sedang / Berat / Sangat Berat*).
- **Akses Psikolog & Ekspor PDF:** Perhitungan skor × 2 (metode Lovibond & Lovibond 1995) dan kategori keparahan hanya tampil di **Portal Psikolog** dilengkapi tombol **Unduh PDF** berlogo Humind untuk dibaca sebelum/saat sesi.

### 5.6. Ruang Telekonseling (`50 menit`), Rangkuman & Ulasan Pasca-Sesi
- **Akses Ruang:** Dibuka mulai `5 menit` sebelum jadwal sesi dimulai (`Chat`, `Voice Call`, `Video Call`).
- **Timer & Penutupan:** Hitung mundur `50 menit` sinkron dengan pengingat lembut di menit ke-40 dan ke-45; otomatis `completed` di menit ke-50.
- **Rangkuman Pasca-Sesi:** Praktisi menulis `key_takeaways`, `action_plan`, `coping_homework`, dan `recommended_follow_up` yang dikirim ke `/my-schedules` klien.
- **Tulis & Edit Ulasan:** Setelah sesi selesai, klien dapat memberi rating (`1–5`) & komentar singkat dari `/my-schedules` dan memperbaruinya kapan saja (mis. setelah membaca rangkuman sesi).

### 5.7. SOP Krisis Darurat & Hotline
- **Bukan Layanan IGD:** Humind bukan fasilitas gawat darurat psikiatri. Pengecualian kerahasiaan berlaku bila terdapat ancaman nyata terhadap keselamatan nyawa.
- **Akses Persisten Tanpa Login:** Daftar hotline 24 jam tersedia kompak di Footer (`SEJIWA 119 ext 8`, `LISA 0811-3815-472`, `Yayasan Pulih 0811-8436-633`, `Kedaruratan Nasional 112`) dan satu baris penafian medis ringkas (`Humind adalah layanan konseling non-IGD dan tidak meresepkan obat.`).
- **Eskalasi Dalam Sesi:** Praktisi dapat mengirim kartu rujukan darurat interaktif (`is_crisis_alert = true`) melalui konfirmasi 2 langkah tanpa memutus sesi otomatis.

### 5.8. Self-Care Gratis Tanpa Login
- **Daily Mood Tracker (`/self-care/mood-tracker`):**
  - 5 karakter vektor flat (`MoodFaceSvg`: `Berat`, `Lelah`, `Netral`, `Baik`, `Segar`), *hero stage* dengan animasi GSAP, slider interaktif `1–5`, strip 7 mood terakhir, maks. `3` tag pemicu mahasiswa, `3` checklist kebiasaan (`Minum air 2L`, `Rehat layar 15 menit`, `Napas tenang 60 detik`), dan catatan singkat.
  - Tanpa login disimpan di `localStorage`; saat login tersinkron/digabung ke akun dan tampil konsisten dengan `MoodFaceSvg` di tab **Mood Tracker Akun** (`/account`).
- **Latihan Napas (`/self-care/latihan-napas`):**
  - Layout 2 kolom *above-the-fold* (tombol mulai langsung terlihat tanpa scroll).
  - 3 teknik: **Box `4–4–4–4`**, **Tenang `4–7–8`**, dan **Lega `4–2–6`**; pilihan durasi `60 dtk`, `2 mnt`, `3 mnt`.
  - Animasi perimeter tracer SVG berbasis **GSAP**, toggle suara lonceng lembut (Web Audio API), dan refleksi singkat pasca-latihan.
  - CTA atas footer disembunyikan di halaman Self-Care agar pengguna tetap tenang.

### 5.9. Portal Praktisi (`/psychologist/*`)
- **Adaptif Berdasarkan `provider_type`:** Satu portal dipakai bersama oleh Psikolog dan Konselor Sebaya:
  - *Psikolog:* menampilkan info izin (`SIPPK`/`SILP`/`STR`) + masa berlaku (pengingat H-60), pilihan tier pengalaman (`0–4 tahun` / `5+ tahun`), `8` pendekatan psikologi, serta panel/unduh PDF **DASS-21**.
  - *Konselor Sebaya:* menyembunyikan info izin/tahun praktik & DASS-21, menampilkan `4` pendekatan konseling.
- **Ruang Sesi `50 menit` (`/psychologist/room/:sessionId`):** Full-screen fokus, panel kiri/kanan *resizable*, chat *minimizable* dengan badge `+N`, pratinjau kamera/mic lokal (`getUserMedia`), tombol **Kirim Kartu Krisis** (2 langkah), aksi `no_show`, serta panel konteks & riwayat.
- **Catatan Klinis Privat vs Rangkuman Klien:** Dipisahkan ketat; `private_clinical_notes` terenkripsi *at rest* dan mutlak tidak tampil ke akun klien.
- **Pendapatan & Pencairan *On-Demand* (`/psychologist/earnings`):**
  - **Bagi hasil seragam `70% Mitra / 30% Platform`** dihitung dari harga bersih per sesi setelah diskon bundling.
  - Untuk Psikolog, nominal merupakan **penghasilan bruto sebelum PPh 21 Tenaga Ahli (`2,5%` efektif sesuai PMK 168/2023)**.
  - Ringkasan disederhanakan menjadi **2 kartu utama**: **`Saldo Siap Cair`** dan **`Total Sudah Dicairkan`** (kartu *Menunggu Sesi & Proses* dihapus agar tidak ambigu). Tabel rincian hanya menampilkan sesi yang sudah selesai.
  - Pencairan *on-demand* minimal **`Rp100.000`** (`requested` → `processing` → `paid_out`, SLA 1–2 hari kerja).
- **Tiket Koordinasi Admin (`/psychologist/support`):** Format `ADM-YYYYMM-XXX`.

### 5.10. Admin Panel (`/admin/*`)
Dilindungi `RequireRole` (`role = 'admin'`) dengan 7 sub-halaman:
1. `/admin` — Dashboard ringkasan operasional.
2. `/admin/users` — Manajemen akun klien.
3. `/admin/psychologists` — Kurasi & verifikasi akun Psikolog / Konselor Sebaya (izin & status aktif).
4. `/admin/schedules` — Pemantauan jadwal & sesi.
5. `/admin/transactions` — Pemantauan transaksi QRIS & pencairan (*payout*).
6. `/admin/reports` — Laporan & tiket koordinasi.
7. `/admin/settings` — Konfigurasi sistem & paket.

---

## 6. Kebutuhan Non-Fungsional (NFR)

- **Keamanan & Privasi:** HTTPS/TLS 1.3, WSS untuk chat, WebRTC DTLS-SRTP untuk audio/video, enkripsi *at rest* (AES-256) untuk data sensitif, Row-Level Security (RLS) di Supabase, pemisahan ketat `legal_full_name` vs `alias_name`, serta larangan keras mengembalikan skor/label DASS-21 ke role `client`.
- **Performa:** FCP < 1.8 dtk, LCP < 2.5 dtk (code-splitting `React.lazy` & `manualChunks`), latensi chat < 300 ms.
- **Responsivitas:** Proporsional di mobile (`360px+`), tablet (`768px+`), dan desktop (`1280px+`).
- **Aksesibilitas & Calm Ergonomics:** Menghormati `prefers-reduced-motion`, kontras minimum WCAG AA (`4.5:1`), navigasi keyboard + fokus terlihat.

---

## 7. Peta Rute Frontend (`AppRoutes.jsx`)

| Grup | Path | Keterangan |
| :--- | :--- | :--- |
| **Auth** | `/login`, `/register` | Login & registrasi siap *production* |
| **Publik** | `/` | Landing Page (`#cara-mulai`, `#faq`) |
| **Publik** | `/about` | Tentang Humind (ilustrasi *line-art*) |
| **Konseling** | `/konseling` | Direktori gabungan Konselor Sebaya & Psikolog |
| **Konseling** | `/konseling/panduan` | Kuis panduan pilih layanan (4 pertanyaan) |
| **Konseling** | `/psikolog`, `/psikolog/:slug` | Direktori & profil lengkap Psikolog |
| **Konseling** | `/konselor`, `/konselor/:slug` | Direktori & profil lengkap Konselor Sebaya |
| **Self-Care** | `/self-care/mood-tracker` | Daily Mood Tracker (tanpa login) |
| **Self-Care** | `/self-care/latihan-napas` | Latihan Napas 3 teknik (tanpa login) |
| **Checkout (`client`)** | `/pembayaran/ringkasan`, `/pembayaran/metode`, `/pembayaran/qris` | Alur pembayaran 3 halaman (Midtrans QRIS) |
| **Pra-Sesi (`client`)** | `/persiapan-sesi/:sessionId` | DASS-21 pra-sesi (khusus Psikolog, tanpa skor di klien) |
| **Klien (`client`)** | `/my-schedules`, `/account` | Jadwal, kuota, ulasan pasca-sesi, profil, kontak darurat, riwayat |
| **Praktisi (`psychologist`)** | `/psychologist`, `/sessions`, `/schedules`, `/summaries`, `/earnings`, `/profile`, `/support`, `/room/:sessionId` | Portal Praktisi adaptif (Psikolog & Konselor Sebaya) |
| **Admin (`admin`)** | `/admin`, `/users`, `/psychologists`, `/schedules`, `/transactions`, `/reports`, `/settings` | Admin Panel |
| **Legacy Redirects** | `/psychologists*`, `/wellness*`, `/self-care`, `/pembayaran` | Redirect otomatis ke struktur URL baru |

---

## 8. Kontrak API (v2 Proposed)

- **Frontend:** React + Vite + Tailwind CSS + Motion + GSAP + Phosphor Icons + `@fontsource`.
- **Backend & Database:** REST API (headless JSON, JWT `Bearer`), PostgreSQL 15+ (Supabase), WebSocket / WebRTC (LiveKit/Agora), *Payment Adapter* (**Midtrans QRIS** aktif; VA siap ditambahkan).

| Method | Endpoint | Deskripsi | Akses |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Daftar akun (termasuk opsi alias anonim) | Publik |
| `POST` | `/api/v1/auth/login` | Login & penerbitan JWT | Publik |
| `GET` / `PUT` | `/api/v1/account/profile` | Baca/ubah identitas, alias, & kontak darurat klien | Klien |
| `GET` | `/api/v1/counseling/packages` | Daftar paket flat `50 menit` per `provider_type` & `experience_range` (`1/2/4` sesi, `0%/10%/15%`) | Publik |
| `GET` | `/api/v1/practitioners` | Direktori Konselor Sebaya & Psikolog (`?provider_type=&specialty=`) | Publik |
| `GET` | `/api/v1/practitioners/:slug` | Detail profil, pendekatan, & ulasan publik (inisial saja) | Publik |
| `GET` | `/api/v1/practitioners/:id/slots` | Slot jadwal tersedia per tanggal | Publik / Klien |
| `GET` | `/api/v1/practitioners/:id/reviews` | Daftar ulasan publik (`client_initial`, tanpa `user_id`) | Publik |
| `PUT` | `/api/v1/psychologist/schedules` | Praktisi mengatur slot praktik rutin mingguan miliknya | Praktisi |
| `POST` | `/api/v1/bookings/order` | Membuat order paket, menyimpan *Informed Consent*, mengunci slot `15 menit` | Klien |
| `POST` | `/api/v1/bookings/schedule-next` | Menjadwalkan sisa kuota paket multi-sesi (`2`/`4`) | Klien |
| `POST` | `/api/v1/payments/charge` | Membuat tagihan **QRIS Midtrans** | Klien |
| `POST` | `/api/v1/payments/webhook` | Callback status pembayaran dari Midtrans | Service |
| `POST` | `/api/v1/sessions/:id/dass21` | Kirim jawaban DASS-21 pra-sesi (khusus sesi Psikolog; respons tanpa skor) | Klien |
| `GET` | `/api/v1/sessions/:id/dass21/status` | Cek status sudah mengisi / belum (tanpa skor) | Klien |
| `GET` | `/api/v1/psychologist/sessions/:id/dass21` | Ambil skor × 2, kategori keparahan, & item jawaban (privat) | Psikolog |
| `POST` / `PUT` | `/api/v1/sessions/:id/review` | Tulis atau perbarui ulasan klien pasca-sesi | Klien |
| `GET` | `/api/v1/counseling/:id/messages` | Riwayat pesan terenkripsi sesi terkait | Klien / Praktisi |
| `POST` / `GET` | `/api/v1/counseling/:id/summary` | Simpan & baca rangkuman pasca-sesi | Praktisi / Klien |
| `PUT` / `GET` | `/api/v1/counseling/:id/private-note` | Simpan & baca catatan klinis privat | Praktisi |
| `PATCH` | `/api/v1/counseling/:id/no-show` | Menandai sesi `no_show` setelah batas tunggu 15–20 menit | Praktisi |
| `GET` / `PUT` | `/api/v1/psychologist/profile` | Baca/ubah profil, `approach_slugs` (maks. 3), `experience_range`, & `is_active` | Praktisi |
| `POST` | `/api/v1/psychologist/profile/avatar` | Upload foto profil praktisi ke storage | Praktisi |
| `GET` / `POST` | `/api/v1/psychologist/support-tickets` | Daftar & buat tiket koordinasi ke admin (`ADM-YYYYMM-XXX`) | Praktisi |
| `GET` | `/api/v1/psychologist/earnings` | Saldo siap cair, total dicairkan, & rincian sesi selesai (`70/30`) | Praktisi |
| `GET` / `POST` | `/api/v1/psychologist/payouts` | Riwayat & pengajuan pencairan *on-demand* (`PAY-YYYYMM-XXX`) | Praktisi |
| `POST` / `GET` | `/api/v1/wellness/mood` | Simpan & baca riwayat mood (`mood_logs`) | Klien |
| `GET` / `PATCH` | `/api/v1/admin/*` | Manajemen users, praktisi, verifikasi izin, jadwal, transaksi, payout, laporan | Admin |

---

## 9. Pembagian Tim & RACI Ringkas

| Anggota | Peran | Cakupan Utama |
| :--- | :--- | :--- |
| **Rozin** | PM & FE Visual | Roadmap, sistem desain, UI slicing, landing, direktori, self-care |
| **Alif** | FE Logic & UX | Integrasi API, state, validasi form, responsivitas |
| **Atta** | BE Lead & API | Auth, endpoint booking/slot, integrasi Midtrans QRIS |
| **Laerra** | BE & Database | ERD, migrasi Supabase + RLS (termasuk DASS-21 & ulasan), realtime chat |
| **Fadiyah** | Research & QA | Riset kebutuhan mahasiswa, kurasi konten & copy, manual test cases |

| Modul | Rozin | Alif | Atta | Laerra | Fadiyah |
| :--- | :---: | :---: | :---: | :---: | :---: |
| PRD, Brand & Design System | **A/R** | C | I | I | C |
| Auth, Mode Anonim & Booking UI | C | **A/R** | C | I | C |
| API, Slot Engine & Midtrans QRIS | C | C | **A/R** | C | I |
| Skema DB, RLS & Realtime Chat | I | C | C | **A/R** | C |
| Riset, Etika & QA | C | C | C | C | **A/R** |

---

## 10. Log Keputusan (Decisions Log)

| ID | Topik | Keputusan | Status |
| :--- | :--- | :--- | :---: |
| **OQ-01** | Brand & Palet | Nama resmi **Humind**; Cobalt `#1353B4`, Teal `#4ED7C7`, Ink `#0B1B35`, Surface `#F4F7FC`; `Bricolage Grotesque` + `Plus Jakarta Sans`. | **LOCKED** |
| **OQ-02** | Durasi Sesi | Sesi konseling dikunci **`50 menit`** (buffer `15 menit`, lead time `2 jam`). Latihan napas fleksibel `60 dtk / 2 mnt / 3 mnt`. | **LOCKED** |
| **OQ-03** | Kepemilikan Jadwal | **Praktisi** membuka slot praktik rutin; **klien** memilih tanggal & slot kosong yang tersedia. | **LOCKED** |
| **OQ-04** | Tier, Tarif & Bundling | **Tarif flat lintas metode (`Chat`/`Voice`/`Video` sama):** Konselor Sebaya **`Rp59.000`**, Psikolog `0–4 thn` **`Rp179.000`**, Psikolog `5+ thn` **`Rp249.000`**. Diskon bundling: **`1 Sesi (0%)` / `2 Sesi (10%)` / `4 Sesi (15%)`**. | **LOCKED** |
| **OQ-05** | Ulasan & Privasi Publik | Ulasan klien (`1–5` + komentar) tampil di halaman profil praktisi **dengan inisial saja** dan dapat diedit pasca-sesi. Kolom `is_visible` disediakan untuk moderasi/tinjauan etika. | **LOCKED** |
| **OQ-06** | DASS-21 Pra-Sesi | Inventori **DASS-21** aktif khusus untuk sesi **Psikolog** (`Konselor Sebaya` tidak mengisi). Skor & kategori keparahan **mutlak tidak tampil ke klien**; hanya tampil di Portal Psikolog (+ unduh PDF). | **LOCKED** |
| **OQ-07** | Self-Care Gratis | Daily Mood Tracker (5 karakter vektor + slider) & Latihan Napas (3 teknik) dapat dipakai tanpa login. | **LOCKED** |
| **OQ-08** | Humind Buddy (AI) | Dijadwalkan ke **Fase 2** agar MVP Fase 1 fokus pada alur konseling inti. | **LOCKED** |
| **OQ-09** | Payment Gateway | MVP mengaktifkan **QRIS via Midtrans** terlebih dahulu; arsitektur memakai *Payment Adapter* agar VA/e-wallet mudah ditambahkan kemudian. | **LOCKED** |
| **OQ-10** | Bagi Hasil & Pajak | Bagi hasil seragam **`70% Mitra / 30% Platform`** dari harga bersih pasca diskon. Honor Psikolog berstatus bruto sebelum **PPh 21 Tenaga Ahli (`2,5%` efektif, PMK 168/2023)**. | **LOCKED** |
| **OQ-11** | Onboarding & Izin Praktisi | Kurasi tertutup admin (Opsi A), pemisahan `verification_status` vs `is_active`, nomor izin dinamis (`SIPPK`/`SILP`/`STR`) khusus **Psikolog** + pengingat H-60. **Konselor Sebaya** tanpa tampilan izin & tahun praktik. | **LOCKED** |
| **OQ-12** | Catatan Klinis Privat | Dipisahkan dari `session_summaries` melalui `private_clinical_notes` (terenkripsi, hanya praktisi terkait). | **LOCKED** |
| **OQ-13** | Model Pencairan (*Payout*) | Pencairan *on-demand* (min. `Rp100.000`), SLA manual 1–2 hari kerja di MVP. Kartu *Menunggu Sesi & Proses* dihapus dari UI Pendapatan. | **LOCKED** |
| **OQ-14** | Panduan Pilih Layanan | Kuis 4 pertanyaan (`/konseling/panduan`) tanpa skor/diagnosis untuk membantu klien memilih jalur Konselor Sebaya vs Psikolog. | **LOCKED** |
| **OQ-15** | Pendekatan Praktisi | Multi-select maks. 3 pendekatan (`8` baku Psikolog / `4` baku Konselor Sebaya + *Lainnya*) dengan popup penjelasan bahasa awam (`?`); field bahasa `ID/EN` dihapus. | **LOCKED** |
| **OQ-16** | Jalur Kampus & Login UI | Switcher `Kampus Mitra (Segera)` & tombol demo dihapus dari `/login` agar antarmuka siap *production*. | **LOCKED** |

---

## 11. Metrik Keberhasilan & Uji Penerimaan (MVP)

- **Zero Double-Booking:** `0` bentrok slot untuk praktisi, tanggal, dan jam yang sama.
- **Zero DASS-21 Leakage:** `0` respons API/UI sisi klien yang membocorkan angka skor atau label keparahan DASS-21.
- **Alur Kritis Lulus Uji:** Guest → Mood/Latihan Napas (tanpa login) → Panduan 4 Pertanyaan → Login → Pilih Praktisi & Slot (`50 menit`, tarif flat + bundling `0%/10%/15%`) → *Informed Consent* → Ringkasan → Midtrans QRIS → DASS-21 (jika Psikolog) → Ruang Sesi → Rangkuman & Tulis/Edit Ulasan.
- **Tingkat Penyelesaian Booking:** Target ≥ 75% dari pemilihan slot hingga konfirmasi pembayaran.
- **Reliabilitas Chat:** ≥ 99.9% pesan terkirim sukses dalam sesi aktif.
