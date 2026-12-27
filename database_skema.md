# Entity Relationship Diagram (ERD) & Database Schema — Humind

> **Dokumen Referensi:** [PRD.md](PRD.md) **v2.0.0**  
> **Diperbarui:** 27 Desember 2026  
> **Target Rilis:** MVP Fase 1 (Web-First, Mobile-Responsive, PWA-Ready)  
> **Database Engine:** PostgreSQL 15+ (Supabase Native + Row-Level Security)  
> **Catatan Durasi:** Sesi konseling dikunci **`50 menit`** (jeda buffer minimal **`15 menit`**). *Latihan Napas* (`4–4–4–4`, `4–7–8`, `4–2–6`) adalah fitur relaksasi mandiri (`60 dtk` / `2 mnt` / `3 mnt`) dan tidak dicatat sebagai sesi konseling.

> **Ringkasan Penyesuaian untuk Tim Backend & DB (v1.6.0 → v2.0.0):**
> 1. **Dual-tier dalam tabel yang sama (backward-friendly):** `psychologist_profiles` tetap dipertahankan agar semua FK `psychologist_id` tidak perlu dirombak; ditambah `slug`, `provider_type` (`psychologist` | `counselor`), `experience_range` (`0-4` | `5+`), `license_type` (dinamis: `SIPPK` / `SILP` / `SIPP`), `str_number`, `specialization_slug`, `education`, `education_history`, `scope_summary`, `approach_slugs` (maks. 3), `approach_custom`, `bio_full`. Kolom `sipp_number` menjadi **nullable** (wajib hanya untuk `psychologist`). Kolom `languages` ditandai *deprecated*.
> 2. **Tarif flat & diskon baru (`counseling_packages`):** Tambah `provider_type` & `experience_range` (atau `pricing_tier`). Seed harga flat (`chat`/`call`/`video` sama): **`59000` / `179000` / `249000`**, diskon **`0% / 10% / 15%`**.
> 3. **Bagi hasil `70/30` (`psychologist_earnings`):** Ubah default `share_percentage` dari `80.00` ke **`70.00`** + catatan PPh 21 `2,5%` efektif (PMK 168/2023) untuk Psikolog.
> 4. **Tabel baru `dass21_submissions`:** Menyimpan jawaban & skor × 2 inventori pra-sesi DASS-21 khusus sesi Psikolog dengan **RLS ketat (skor/severity DILARANG terbaca oleh role `client`)**.
> 5. **Tabel baru `practitioner_reviews`:** Menyimpan ulasan & rating `1–5` pasca-sesi yang dapat diedit klien; tampilan publik hanya mengekspos `client_initial` (bukan `user_id` atau `legal_full_name`).
> 6. **Kontak darurat klien (`profiles`):** Tambah kolom opsional `emergency_contact_name`, `emergency_contact_relation`, `emergency_contact_phone` selaras dengan tab *Kontak Darurat* di `/account`.
> 7. **Pembayaran (`transactions`):** MVP aktif menggunakan **`QRIS` via Midtrans**; kolom `payment_method` tetap fleksibel agar VA mudah diaktifkan belakangan.
> 8. **Upload foto profil:** Gunakan Supabase Storage bucket `practitioner-avatars` dan simpan URL publiknya di `psychologist_profiles.avatar_url`.

---

## 1. Visual Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    %% Profil & Autentikasi
    AUTH_USERS ||--|| PROFILES : "extends (1:1)"
    PROFILES ||--o| PSYCHOLOGIST_PROFILES : "has practitioner role (0..1)"
    PROFILES ||--o{ COUNSELING_ORDERS : "orders packages"
    PROFILES ||--o{ MOOD_LOGS : "logs daily emotion"
    PROFILES ||--o{ CHAT_MESSAGES : "sends messages"
    PROFILES ||--o{ DASS21_SUBMISSIONS : "submits pre-session"
    PROFILES ||--o{ PRACTITIONER_REVIEWS : "writes/edits review"

    %% Praktisi (Psikolog & Konselor Sebaya), Spesialisasi & Jadwal
    PSYCHOLOGIST_PROFILES ||--o{ PSYCHOLOGIST_SPECIALTIES : "possesses"
    SPECIALTIES ||--o{ PSYCHOLOGIST_SPECIALTIES : "categorizes"
    PSYCHOLOGIST_PROFILES ||--o{ PSYCHOLOGIST_SCHEDULES : "opens recurring slots"
    PSYCHOLOGIST_PROFILES ||--o{ COUNSELING_SESSIONS : "attends session"
    PSYCHOLOGIST_PROFILES ||--o{ SESSION_SUMMARIES : "writes client summary"
    PSYCHOLOGIST_PROFILES ||--o{ PRIVATE_CLINICAL_NOTES : "writes private notes"
    PSYCHOLOGIST_PROFILES ||--o{ PSYCHOLOGIST_SUPPORT_TICKETS : "submits tickets"
    PSYCHOLOGIST_PROFILES ||--o| PSYCHOLOGIST_PAYOUT_ACCOUNTS : "registers bank (0..1)"
    PSYCHOLOGIST_PROFILES ||--o{ PSYCHOLOGIST_EARNINGS : "earns per session"
    PSYCHOLOGIST_PROFILES ||--o{ PSYCHOLOGIST_PAYOUTS : "requests payouts"
    PSYCHOLOGIST_PROFILES ||--o{ PRACTITIONER_REVIEWS : "receives reviews"

    %% Transaksi & Pemesanan
    COUNSELING_PACKAGES ||--o{ COUNSELING_ORDERS : "selected in"
    COUNSELING_ORDERS ||--o{ TRANSACTIONS : "billed via"
    COUNSELING_ORDERS ||--o{ COUNSELING_SESSIONS : "allocates quota to"

    %% Ruang Konseling, DASS-21, Ulasan & Interaksi
    COUNSELING_SESSIONS ||--o| DASS21_SUBMISSIONS : "optional pre-session (psychologist only)"
    COUNSELING_SESSIONS ||--o| SESSION_SUMMARIES : "documented for client (1:1)"
    COUNSELING_SESSIONS ||--o| PRIVATE_CLINICAL_NOTES : "documented privately (1:1)"
    COUNSELING_SESSIONS ||--o| PRACTITIONER_REVIEWS : "reviewed after complete (0..1)"
    COUNSELING_SESSIONS ||--o| PSYCHOLOGIST_EARNINGS : "generates earning (1:1)"
    COUNSELING_SESSIONS ||--o{ CHAT_MESSAGES : "contains encrypted chats"
    PSYCHOLOGIST_PAYOUTS ||--o{ PSYCHOLOGIST_EARNINGS : "batches settled rows"

    PROFILES {
        uuid id PK "FK auth.users.id"
        text email UK "Email resmi pengguna"
        text legal_full_name "Nama legal (administrasi/hukum)"
        text alias_name "Nama samaran (Mode Curhat Anonim)"
        text phone_number "Nomor telepon pengguna"
        text emergency_contact_name "Opsional nama kontak darurat (/account)"
        text emergency_contact_relation "Opsional relasi kontak darurat"
        text emergency_contact_phone "Opsional telepon kontak darurat"
        user_role role "client | psychologist | admin"
        timestamptz created_at
        timestamptz updated_at
    }

    PSYCHOLOGIST_PROFILES {
        uuid id PK "UUID praktisi"
        uuid user_id FK "UK -> profiles.id"
        text slug UK "Slug URL (/psikolog/:slug, /konselor/:slug)"
        provider_type provider_type "psychologist | counselor"
        experience_range experience_tier "NULL untuk counselor | 0-4 | 5+"
        text full_name_with_title "Nama lengkap + gelar"
        text clinical_role "Psikolog | Konselor Sebaya"
        license_type license_type "NULL untuk counselor | SIPPK | SILP | SIPP"
        text sipp_number UK "Partial UNIQUE (wajib hanya psychologist)"
        text str_number "Opsional nomor STR (khusus psychologist)"
        date sipp_expires_at "Masa berlaku izin (pengingat H-60)"
        text sipp_document_url "Dokumen izin privat (khusus admin)"
        psychologist_verification_status verification_status "pending | verified | expired | suspended"
        text specialization_slug "klinis-dewasa | pendidikan | industri-organisasi"
        text education "Ringkasan pendidikan terakhir"
        jsonb education_history "Array riwayat pendidikan"
        text scope_summary "Ringkasan lingkup layanan"
        jsonb approach_slugs "Array maks. 3 slug baku"
        text approach_custom "Opsional pendekatan tambahan singkat"
        text approach "Label gabungan tampilan (opsional/derived)"
        text languages "DEPRECATED (tidak dipakai di UI v2)"
        jsonb supported_methods "Array ['chat','call','video']"
        text bio_summary "Ringkasan profil singkat"
        text bio_full "Profil lengkap halaman detail"
        text avatar_url "URL foto profil (Storage: practitioner-avatars)"
        int years_of_experience "Lama praktik (0/NULL untuk counselor)"
        boolean is_active "Toggle Menerima Klien / Jeda oleh praktisi"
        timestamptz created_at
        timestamptz updated_at
    }

    SPECIALTIES {
        uuid id PK "UUID spesialisasi"
        text slug UK "Slug 6 kategori mahasiswa"
        text display_name "Nama tampilan bahasa manusia"
        text description "Penjelasan konteks masalah"
        timestamptz created_at
    }

    PSYCHOLOGIST_SPECIALTIES {
        uuid psychologist_id PK, FK "FK -> psychologist_profiles.id"
        uuid specialty_id PK, FK "FK -> specialties.id"
    }

    PSYCHOLOGIST_SCHEDULES {
        uuid id PK "UUID slot template mingguan"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        int day_of_week "1 (Senin) - 7 (Minggu)"
        time start_time "Jam mulai (diatur praktisi)"
        time end_time "start_time + 50 menit"
        boolean is_active "Slot dibuka / ditutup praktisi"
    }

    COUNSELING_PACKAGES {
        uuid id PK "UUID paket terstandar"
        counseling_tier pricing_tier "counselor | psychologist | psychologist_experienced"
        provider_type provider_type "counselor | psychologist"
        experience_range experience_tier "NULL | 0-4 | 5+"
        counseling_method counseling_method "chat | call | video (tarif flat sama)"
        int session_count "1 | 2 | 4 sesi"
        int duration_minutes "Terkunci 50 menit"
        numeric original_price_idr "Harga normal sebelum diskon"
        numeric discount_percentage "Diskon bundling (0%, 10%, 15%)"
        numeric final_price_idr "Harga final setelah potongan"
        boolean is_active "Status paket aktif"
        timestamptz created_at
    }

    COUNSELING_ORDERS {
        uuid id PK "UUID order pemesanan"
        text order_number UK "Format: ORD-YYYYMM-XXXX"
        uuid user_id FK "FK -> profiles.id"
        uuid package_id FK "FK -> counseling_packages.id"
        int total_sessions "1 | 2 | 4"
        int used_sessions "Kuota sudah dijadwalkan"
        int remaining_sessions "Sisa kuota aktif"
        order_status order_status "pending_payment | paid | completed | cancelled | expired"
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSACTIONS {
        uuid id PK "UUID transaksi"
        uuid order_id FK "FK -> counseling_orders.id"
        text payment_gateway_ref "Order/Transaction ID Midtrans"
        text payment_method "MVP: QRIS (siap VA_BCA dll. nanti)"
        numeric gross_amount_idr "Nominal tagihan"
        payment_status payment_status "pending | paid | failed | expired | refunded"
        text payment_url "Tautan pembayaran eksternal"
        text qr_payload "Payload kode QRIS dinamis"
        timestamptz expires_at "Batas waktu bayar (15 menit)"
        timestamptz paid_at "Waktu callback lunas"
        jsonb raw_response "Log payload webhook"
        timestamptz created_at
        timestamptz updated_at
    }

    COUNSELING_SESSIONS {
        uuid id PK "UUID sesi konsultasi"
        uuid order_id FK "FK -> counseling_orders.id"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        int session_number "Sesi ke-1..4"
        date scheduled_date "Tanggal pilihan dari slot praktisi"
        time start_time "Jam mulai sesi"
        time end_time "Jam berakhir (50 menit)"
        identity_mode identity_mode "real_name | anonymous"
        text client_display_name "Snapshot nama tampil di ruang sesi"
        timestamptz informed_consent_accepted_at "Waktu persetujuan Informed Consent"
        session_status session_status "locked | scheduled | ongoing | completed | cancelled | no_show"
        boolean is_crisis_alert "Flag kartu rujukan darurat aktif"
        text no_show_note "Catatan singkat bila klien no-show"
        timestamptz lock_expires_at "Batas hold slot (15 menit)"
        text webrtc_room_id UK "ID ruang WebRTC (LiveKit/Agora)"
        timestamptz created_at
        timestamptz updated_at
    }

    DASS21_SUBMISSIONS {
        uuid id PK "UUID hasil DASS-21"
        uuid session_id FK "UK -> counseling_sessions.id"
        uuid user_id FK "FK -> profiles.id"
        jsonb answers "Map item 1..21 nilai 0..3"
        int depression_raw "Skor mentah depresi (0..21)"
        int anxiety_raw "Skor mentah cemas (0..21)"
        int stress_raw "Skor mentah stres (0..21)"
        int depression_score "raw * 2 (0..42) - PRIVAT PSIKOLOG"
        int anxiety_score "raw * 2 (0..42) - PRIVAT PSIKOLOG"
        int stress_score "raw * 2 (0..42) - PRIVAT PSIKOLOG"
        text depression_severity "Normal..Sangat Berat - PRIVAT"
        text anxiety_severity "Normal..Sangat Berat - PRIVAT"
        text stress_severity "Normal..Sangat Berat - PRIVAT"
        timestamptz submitted_at
    }

    PRACTITIONER_REVIEWS {
        uuid id PK "UUID ulasan"
        uuid session_id FK "UK -> counseling_sessions.id"
        uuid practitioner_id FK "FK -> psychologist_profiles.id"
        uuid user_id FK "FK -> profiles.id (privat)"
        text client_initial "Hanya inisial tampil publik (mis. K.)"
        counseling_method session_method "chat | call | video"
        int rating "1 s/d 5"
        text comment "Komentar ulasan klien"
        boolean is_visible "Flag moderasi/etika publik"
        timestamptz created_at
        timestamptz updated_at
    }

    PRIVATE_CLINICAL_NOTES {
        uuid id PK "UUID catatan privat"
        uuid session_id FK "UK -> counseling_sessions.id"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        clinical_risk_level risk_level "low | moderate | high"
        text observation_enc "Observasi klinis & afek (terenkripsi)"
        text clinical_hypothesis_enc "Hipotesis & intervensi (terenkripsi)"
        text next_session_focus_enc "Fokus sesi lanjutan (terenkripsi)"
        timestamptz updated_at
    }

    PSYCHOLOGIST_SUPPORT_TICKETS {
        uuid id PK "UUID tiket"
        text ticket_number UK "Format: ADM-YYYYMM-XXX"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        text topic "sipp | emergency_reschedule | technical | payout | other"
        text subject "Subjek permintaan"
        text message "Detail pesan"
        text reference_number "Opsional nomor izin / kode order"
        support_ticket_status status "pending | in_progress | resolved"
        text admin_note "Tanggapan admin"
        timestamptz created_at
    }

    PSYCHOLOGIST_PAYOUT_ACCOUNTS {
        uuid id PK "UUID rekening"
        uuid psychologist_id FK "UK -> psychologist_profiles.id"
        text bank_name "Nama bank tujuan"
        text account_number_enc "Nomor rekening (terenkripsi)"
        text account_holder_name "Nama pemilik rekening"
        boolean verified "Diverifikasi admin"
        timestamptz updated_at
    }

    PSYCHOLOGIST_EARNINGS {
        uuid id PK "UUID rincian pendapatan"
        uuid session_id FK "UK -> counseling_sessions.id"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        uuid payout_id FK "NULLABLE -> psychologist_payouts.id"
        numeric net_price_idr "Harga bersih/sesi pasca diskon"
        numeric share_percentage "70.00 (70% Mitra / 30% Platform)"
        numeric psychologist_share_idr "Hak bruto mitra"
        numeric platform_fee_idr "Porsi platform (30%)"
        numeric estimated_pph21_idr "Estimasi 2.5% untuk psychologist (opsional)"
        earning_status status "pending | holding | available | requested | processing | paid_out"
        timestamptz created_at
    }

    PSYCHOLOGIST_PAYOUTS {
        uuid id PK "UUID pencairan"
        text payout_number UK "Format: PAY-YYYYMM-XXX"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        numeric amount_idr "Nominal pencairan (min. 100000)"
        payout_status status "requested | processing | paid_out | rejected"
        text transfer_ref "Nomor referensi transfer"
        text admin_note "Catatan tim finance"
        timestamptz requested_at
        timestamptz paid_at
    }

    SESSION_SUMMARIES {
        uuid id PK "UUID rangkuman"
        uuid session_id FK "UK -> counseling_sessions.id"
        uuid psychologist_id FK "FK -> psychologist_profiles.id"
        text key_takeaways "Poin utama hasil konseling"
        text action_plan "Rencana aksi pemulihan"
        text coping_homework "Latihan mandiri disarankan"
        boolean recommended_follow_up "Saran tindak lanjut"
        timestamptz created_at
        timestamptz updated_at
    }

    CHAT_MESSAGES {
        uuid id PK "UUID pesan"
        uuid session_id FK "FK -> counseling_sessions.id"
        uuid sender_id FK "FK -> profiles.id"
        text message_body_enc "Isi pesan terenkripsi (AES)"
        boolean is_crisis_alert "Flag protokol darurat SEJIWA 119"
        timestamptz sent_at "Waktu kirim"
    }

    MOOD_LOGS {
        uuid id PK "UUID catatan mood"
        uuid user_id FK "FK -> profiles.id"
        int mood_score "1 Berat | 2 Lelah | 3 Netral | 4 Baik | 5 Segar"
        jsonb trigger_tags "Array maks. 3 tag pemicu"
        boolean habit_water "Opsional checklist air 2L"
        boolean habit_screen_break "Opsional rehat layar 15m"
        boolean habit_breathing "Opsional napas tenang 60 detik"
        text notes "Catatan reflektif singkat"
        timestamptz logged_at "Waktu check-in"
    }
```

---

## 2. Pemetaan Aturan Bisnis PRD v2.0.0 ke Integritas Database

| Modul PRD | Aturan Bisnis | Implementasi Tabel / Kolom | Constraint & Validasi |
| :--- | :--- | :--- | :--- |
| **Mode Curhat Anonim & Kontak Darurat** | Pemisahan identitas legal vs ruang sesi; menyimpan kontak darurat di `/account`. | `profiles.legal_full_name`, `alias_name`, `emergency_contact_*`, `counseling_sessions.identity_mode`, `client_display_name` | Snapshot `client_display_name` diisi `alias_name` bila `identity_mode = 'anonymous'`. |
| **Dual-Tier Praktisi** | Mendukung **Psikolog** (`0–4` / `5+` thn, wajib izin aktif) dan **Konselor Sebaya** (tanpa izin/SIPP & tanpa tahun praktik). | `psychologist_profiles.provider_type`, `experience_range`, `license_type`, `sipp_number`, `slug` | `CHECK ((provider_type = 'counselor' AND sipp_number IS NULL) OR (provider_type = 'psychologist' AND sipp_number IS NOT NULL))` + partial `UNIQUE` index pada `sipp_number WHERE sipp_number IS NOT NULL`. |
| **Pendekatan Praktisi** | Multi-select maks. `3` pendekatan baku (`8` Psikolog / `4` Konselor Sebaya) + `approach_custom`. | `psychologist_profiles.approach_slugs`, `approach_custom` | `CHECK (jsonb_typeof(approach_slugs) = 'array' AND jsonb_array_length(approach_slugs) <= 3)`. |
| **Ulasan Klien (Inisial Saja)** | Tampil di profil praktisi tanpa membocorkan identitas asli; klien dapat tulis & edit setelah sesi selesai. | `practitioner_reviews` (`session_id`, `client_initial`, `rating`, `comment`, `is_visible`) | `session_id UNIQUE`, `CHECK (rating BETWEEN 1 AND 5)`. Query publik wajib melalui view/endpoint tanpa `user_id`. |
| **DASS-21 Pra-Sesi (Privat Psikolog)** | Hanya untuk sesi `psychologist`. **Zero leakage** skor/kategori ke akun klien. | `dass21_submissions` (`answers`, `*_raw`, `*_score`, `*_severity`) | `session_id UNIQUE`. **RLS ketat:** role `client` dilarang `SELECT` kolom skor/severity; cek status hanya lewat RPC/endpoint boolean (`has_submitted`). |
| **Tarif Flat & Diskon Bundling** | Harga sama untuk `chat`/`call`/`video`; `59k` / `179k` / `249k`; diskon `0% / 10% / 15%`. | `counseling_packages` (`pricing_tier`, `provider_type`, `experience_range`, `discount_percentage`) | `CHECK (duration_minutes = 50)`, `CHECK (session_count IN (1, 2, 4))`, `CHECK (discount_percentage IN (0, 10, 15))`. |
| **Kuota Multi-Sesi** | Paket `2` & `4` sesi menyimpan sisa kuota untuk dijadwalkan di `/my-schedules`. | `counseling_orders.total_sessions`, `used_sessions`, `remaining_sessions` | `CHECK (used_sessions + remaining_sessions = total_sessions)`. |
| **Anti Double-Booking & Hold 15m** | 1 slot praktisi hanya untuk 1 klien; slot dikunci `15 menit` saat checkout. | `counseling_sessions.lock_expires_at`, `session_status` | `UNIQUE (psychologist_id, scheduled_date, start_time)`. |
| **Pembayaran Midtrans QRIS** | Batas bayar `15 menit`, konfirmasi wajib via webhook Midtrans. | `transactions.payment_method`, `expires_at`, `qr_payload`, `raw_response` | Default `payment_method = 'QRIS'`; siap diperluas ke VA tanpa ubah struktur. |
| **Bagi Hasil `70/30` & Payout *On-Demand*** | `70%` Mitra / `30%` Platform dari harga bersih pasca diskon; minimal cair `Rp100.000`. | `psychologist_earnings`, `psychologist_payouts`, `psychologist_payout_accounts` | `share_percentage DEFAULT 70.00`, `CHECK (amount_idr >= 100000)`. `session_id UNIQUE` di `psychologist_earnings`. |
| **Catatan Klinis Privat** | Terpisah dari `session_summaries`; terenkripsi & tidak pernah tampil ke klien. | `private_clinical_notes` | `RLS` hanya `psychologist` pemilik sesi. |
| **Daily Mood Tracker** | 5 skala karakter vektor + maks. `3` tag pemicu + 3 kebiasaan kecil. | `mood_logs` | `CHECK (mood_score BETWEEN 1 AND 5)`. |

---

## 3. Tipe Enum PostgreSQL

```sql
CREATE TYPE user_role AS ENUM ('client', 'psychologist', 'admin');
CREATE TYPE provider_type AS ENUM ('psychologist', 'counselor');
CREATE TYPE experience_tier AS ENUM ('0-4', '5+');
CREATE TYPE counseling_tier AS ENUM ('counselor', 'psychologist', 'psychologist_experienced');
CREATE TYPE license_type AS ENUM ('SIPPK', 'SILP', 'SIPP');
CREATE TYPE counseling_method AS ENUM ('chat', 'call', 'video');
CREATE TYPE identity_mode AS ENUM ('real_name', 'anonymous');
CREATE TYPE order_status AS ENUM ('pending_payment', 'paid', 'completed', 'cancelled', 'expired');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'expired', 'refunded');
CREATE TYPE session_status AS ENUM ('locked', 'scheduled', 'ongoing', 'completed', 'cancelled', 'no_show');
CREATE TYPE psychologist_verification_status AS ENUM ('pending', 'verified', 'expired', 'suspended');
CREATE TYPE clinical_risk_level AS ENUM ('low', 'moderate', 'high');
CREATE TYPE support_ticket_status AS ENUM ('pending', 'in_progress', 'resolved');
CREATE TYPE earning_status AS ENUM ('pending', 'holding', 'available', 'requested', 'processing', 'paid_out');
CREATE TYPE payout_status AS ENUM ('requested', 'processing', 'paid_out', 'rejected');
```

> **Catatan Migrasi (bila enum sudah dibuat dari v1.6.0):** Gunakan `CREATE TYPE ...` untuk 4 enum baru (`provider_type`, `experience_tier`, `counseling_tier`, `license_type`). Nilai enum existing tidak ada yang dihapus agar kompatibel mundur.

---

## 4. Kamus Data (Data Dictionary)

### 4.1. `profiles`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `REFERENCES auth.users(id)` | ID pengguna Supabase Auth |
| `email` | `TEXT` | `UNIQUE`, `NOT NULL` | Alamat email aktif |
| `legal_full_name` | `TEXT` | `NOT NULL` | Nama lengkap legal (tidak tampil saat anonim) |
| `alias_name` | `TEXT` | `NULLABLE` | Nama samaran untuk Mode Curhat Anonim |
| `phone_number` | `TEXT` | `NULLABLE` | Nomor telepon pengguna |
| `emergency_contact_name` | `TEXT` | `NULLABLE` | **[BARU v2]** Nama kontak darurat (`/account`) |
| `emergency_contact_relation` | `TEXT` | `NULLABLE` | **[BARU v2]** Relasi (Orang tua, Pasangan, Teman, dll.) |
| `emergency_contact_phone` | `TEXT` | `NULLABLE` | **[BARU v2]** Nomor telepon kontak darurat |
| `role` | `user_role` | `NOT NULL`, `DEFAULT 'client'` | `'client'`, `'psychologist'` (mencakup Konselor Sebaya), atau `'admin'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembuatan akun |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembaruan profil |

### 4.2. `psychologist_profiles` *(Tabel Praktisi Terpadu: Psikolog & Konselor Sebaya)*
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID entitas praktisi |
| `user_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES profiles(id)` | Tautan ke akun `profiles` |
| `slug` | `TEXT` | `UNIQUE`, `NOT NULL` | **[BARU v2]** Slug URL (`/psikolog/:slug` atau `/konselor/:slug`) |
| `provider_type` | `provider_type` | `NOT NULL`, `DEFAULT 'psychologist'` | **[BARU v2]** `'psychologist'` atau `'counselor'` |
| `experience_range` | `experience_tier` | `NULLABLE` | **[BARU v2]** `'0-4'` / `'5+'` (wajib `NULL` untuk `counselor`) |
| `full_name_with_title` | `TEXT` | `NOT NULL` | Nama lengkap + gelar (mis. `M.Psi., Psikolog` / `S.Pd.`) |
| `clinical_role` | `TEXT` | `NOT NULL` | `'Psikolog'` atau `'Konselor Sebaya'` |
| `license_type` | `license_type` | `NULLABLE` | **[BARU v2]** `'SIPPK'`, `'SILP'`, `'SIPP'` (`NULL` untuk `counselor`) |
| `sipp_number` | `TEXT` | `NULLABLE` (partial `UNIQUE`) | Nomor izin aktif; **wajib hanya untuk `psychologist`** |
| `str_number` | `TEXT` | `NULLABLE` | **[BARU v2]** Opsional nomor STR (`NULL` untuk `counselor`) |
| `sipp_expires_at` | `DATE` | `NULLABLE` | Masa berlaku izin (pengingat H-60 untuk `psychologist`) |
| `sipp_document_url` | `TEXT` | `NULLABLE` | Dokumen izin privat (khusus admin) |
| `verification_status` | `psychologist_verification_status` | `NOT NULL`, `DEFAULT 'pending'` | `pending`, `verified`, `expired`, `suspended` |
| `specialization_slug` | `TEXT` | `NULLABLE` | **[BARU v2]** `klinis-dewasa`, `pendidikan`, `industri-organisasi` |
| `education` | `TEXT` | `NULLABLE` | **[BARU v2]** Ringkasan pendidikan terakhir |
| `education_history` | `JSONB` | `NOT NULL`, `DEFAULT '[]'::jsonb` | **[BARU v2]** Array riwayat pendidikan |
| `scope_summary` | `TEXT` | `NULLABLE` | **[BARU v2]** Penjelasan lingkup layanan praktisi |
| `approach_slugs` | `JSONB` | `NOT NULL`, `DEFAULT '[]'::jsonb` | **[BARU v2]** Array maks. `3` slug baku (`cbt`, `act`, `sfbc`, `mi`, dll.) |
| `approach_custom` | `TEXT` | `NULLABLE` | **[BARU v2]** Input singkat pendekatan *Lainnya* |
| `approach` | `TEXT` | `NULLABLE` | Label gabungan *derived* untuk kompatibilitas |
| `languages` | `TEXT` | `NULLABLE` | *Deprecated* — dihapus dari UI v2 |
| `supported_methods` | `JSONB` | `NOT NULL`, `DEFAULT '["chat","call","video"]'::jsonb` | Metode aktif: `chat`, `call`, `video` |
| `bio_summary` | `TEXT` | `NULLABLE` | Ringkasan profil di kartu direktori |
| `bio_full` | `TEXT` | `NULLABLE` | **[BARU v2]** Profil lengkap di halaman detail |
| `avatar_url` | `TEXT` | `NULLABLE` | URL foto profil (Supabase Storage `practitioner-avatars`) |
| `years_of_experience` | `INT` | `NULLABLE`, `DEFAULT 0` | Lama praktik (`NULL`/`0` untuk `counselor`) |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Toggle *Menerima Klien* / *Sedang Jeda* |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu profil dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu profil diubah |

```sql
-- Partial UNIQUE index agar counselor (NULL) tidak bentrok
CREATE UNIQUE INDEX uq_psychologist_license_number
  ON psychologist_profiles (sipp_number)
  WHERE sipp_number IS NOT NULL;

-- Validasi konsistensi izin & pengalaman berdasarkan provider_type
ALTER TABLE psychologist_profiles
  ADD CONSTRAINT chk_provider_license_consistency
  CHECK (
    (provider_type = 'counselor' AND sipp_number IS NULL AND experience_range IS NULL) OR
    (provider_type = 'psychologist' AND sipp_number IS NOT NULL AND experience_range IS NOT NULL)
  );

-- Validasi maksimal 3 pendekatan baku
ALTER TABLE psychologist_profiles
  ADD CONSTRAINT chk_max_three_approaches
  CHECK (jsonb_typeof(approach_slugs) = 'array' AND jsonb_array_length(approach_slugs) <= 3);
```

### 4.3. `specialties` & `psychologist_specialties`
*(Tetap sama dengan v1.6.0 — 6 slug master: `burnout-tugas`, `insomnia-overthinking`, `krisis-arah-karir`, `insecurity-krisis-pd`, `toxic-circle`, `kecemasan-finansial`.)*

### 4.4. `psychologist_schedules`
*(Tetap sama — `day_of_week` `1..7`, `start_time`, `end_time = start_time + 50 menit`, buffer minimal `15 menit`, lead time booking `2 jam`.)*

### 4.5. `counseling_packages` *(Diperbarui v2.0.0 — Tarif Flat & Diskon `0%/10%/15%`)*
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID paket |
| `pricing_tier` | `counseling_tier` | `NOT NULL` | **[BARU v2]** `counselor`, `psychologist`, `psychologist_experienced` |
| `provider_type` | `provider_type` | `NOT NULL` | **[BARU v2]** `counselor` atau `psychologist` |
| `experience_range` | `experience_tier` | `NULLABLE` | **[BARU v2]** `NULL` (counselor), `'0-4'`, `'5+'` |
| `counseling_method` | `counseling_method` | `NOT NULL` | `'chat'`, `'call'`, `'video'` (**tarif flat sama**) |
| `session_count` | `INT` | `NOT NULL`, `CHECK (session_count IN (1, 2, 4))` | Jumlah sesi |
| `duration_minutes` | `INT` | `NOT NULL`, `DEFAULT 50`, `CHECK (duration_minutes = 50)` | Durasi terkunci `50 menit` |
| `original_price_idr` | `NUMERIC(12,2)` | `NOT NULL` | Harga normal sebelum diskon |
| `discount_percentage` | `NUMERIC(5,2)` | `NOT NULL`, `CHECK (discount_percentage IN (0, 10, 15))` | Diskon bundling (`0`, `10`, `15`) |
| `final_price_idr` | `NUMERIC(12,2)` | `NOT NULL` | Total bayar final |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Status ketersediaan |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat |

**Seed Final Paket (`PROVIDER_TIER_PRICING` di `frontend/src/data/specialties.js`):**

| `pricing_tier` | Metode (`chat` / `call` / `video`) | 1 Sesi (0%) | 2 Sesi (10%) | 4 Sesi (15%) |
| :--- | :---: | :---: | :---: | :---: |
| **`counselor`** (*Konselor Sebaya*) | Tarif sama | **`59000`** | `118000` → **`106200`** | `236000` → **`200600`** |
| **`psychologist`** (*0–4 tahun*) | Tarif sama | **`179000`** | `358000` → **`322200`** | `716000` → **`608600`** |
| **`psychologist_experienced`** (*5+ tahun*) | Tarif sama | **`249000`** | `498000` → **`448200`** | `996000` → **`846600`** |

*(Total `3 tier × 3 metode × 3 bundling = 27 baris seed`.)*

### 4.6. `counseling_orders`
*(Tetap sama — `order_number` `ORD-YYYYMM-XXXX`, `total_sessions`, `used_sessions`, `remaining_sessions`, constraint `used_sessions + remaining_sessions = total_sessions`.)*

### 4.7. `transactions`
*(Tetap sama dengan penyesuaian operasional MVP: `payment_method` saat ini aktif **`QRIS`** melalui **Midtrans**; `expires_at = NOW() + 15 menit`; `qr_payload` menyimpan string/URL QRIS Midtrans; `raw_response` menyimpan payload webhook. Kanal VA tetap bisa diaktifkan kelak tanpa migrasi kolom.)*

### 4.8. `counseling_sessions`
*(Tetap sama dengan v1.6.0, dengan catatan bahwa ulasan klien kini dipindahkan ke tabel relasional `practitioner_reviews` — kolom `internal_feedback_score` & `internal_feedback_note` dapat di-deprecate.)*

### 4.9. `dass21_submissions` *(BARU v2.0.0 — Privat Psikolog)*
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID pengisian |
| `session_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES counseling_sessions(id)` | 1 pengisian per sesi Psikolog |
| `user_id` | `UUID` | `NOT NULL`, `REFERENCES profiles(id)` | Klien pengisi |
| `answers` | `JSONB` | `NOT NULL` | Map `{"1": 0..3, ..., "21": 0..3}` |
| `depression_raw` | `INT` | `NOT NULL`, `CHECK (depression_raw BETWEEN 0 AND 21)` | Jumlah item subskala Depresi |
| `anxiety_raw` | `INT` | `NOT NULL`, `CHECK (anxiety_raw BETWEEN 0 AND 21)` | Jumlah item subskala Kecemasan |
| `stress_raw` | `INT` | `NOT NULL`, `CHECK (stress_raw BETWEEN 0 AND 21)` | Jumlah item subskala Stres |
| `depression_score` | `INT` | `NOT NULL`, `CHECK (depression_score BETWEEN 0 AND 42)` | `depression_raw × 2` (Lovibond & Lovibond 1995) |
| `anxiety_score` | `INT` | `NOT NULL`, `CHECK (anxiety_score BETWEEN 0 AND 42)` | `anxiety_raw × 2` |
| `stress_score` | `INT` | `NOT NULL`, `CHECK (stress_score BETWEEN 0 AND 42)` | `stress_raw × 2` |
| `depression_severity` | `TEXT` | `NOT NULL` | `Normal` / `Ringan` / `Sedang` / `Berat` / `Sangat Berat` |
| `anxiety_severity` | `TEXT` | `NOT NULL` | `Normal` / `Ringan` / `Sedang` / `Berat` / `Sangat Berat` |
| `stress_severity` | `TEXT` | `NOT NULL` | `Normal` / `Ringan` / `Sedang` / `Berat` / `Sangat Berat` |
| `submitted_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu kirim klien |

> **Aturan Keamanan Mutlak (RLS + API):**
> - **JANGAN** buat policy `SELECT` pada tabel `dass21_submissions` untuk role `client`.
> - Klien hanya diizinkan melakukan `INSERT` untuk sesi miliknya sendiri yang `provider_type = 'psychologist'` (skor dihitung di server, bukan dikirim dari klien).
> - Untuk menampilkan status *"Sudah diisi"* di `/my-schedules` dan `/persiapan-sesi/:sessionId`, buat fungsi RPC/endpoint `SECURITY DEFINER` yang **hanya** mengembalikan `{ submitted: boolean, submitted_at: timestamptz }`.
> - Hanya `psychologist` pemilik sesi terkait yang dapat membaca `answers`, `*_score`, dan `*_severity`.

### 4.10. `practitioner_reviews` *(BARU v2.0.0 — Ulasan Pasca-Sesi, Inisial Saja)*
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID ulasan |
| `session_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES counseling_sessions(id)` | 1 ulasan per sesi selesai (dapat diedit) |
| `practitioner_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Praktisi yang diulas |
| `user_id` | `UUID` | `NOT NULL`, `REFERENCES profiles(id)` | Klien penulis (**tidak diekspos ke publik**) |
| `client_initial` | `TEXT` | `NOT NULL` | Snapshot inisial (mis. `'K.'`) untuk tampilan publik |
| `session_method` | `counseling_method` | `NOT NULL` | `'chat'`, `'call'`, `'video'` |
| `rating` | `INT` | `NOT NULL`, `CHECK (rating BETWEEN 1 AND 5)` | Nilai bintang `1–5` |
| `comment` | `TEXT` | `NOT NULL` | Komentar pengalaman sesi |
| `is_visible` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Flag visibilitas publik / moderasi etika |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pertama dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu terakhir diedit klien |

```sql
-- View publik yang aman (tanpa user_id & tanpa legal_full_name)
CREATE VIEW public_practitioner_reviews AS
SELECT id, practitioner_id, client_initial, session_method, rating, comment, created_at, updated_at
FROM practitioner_reviews
WHERE is_visible = true;
```

### 4.11. `session_summaries`, `chat_messages`, `private_clinical_notes`, `psychologist_support_tickets`, `psychologist_payout_accounts`, `psychologist_payouts`
*(Struktur tabel tetap sama seperti v1.6.0.)*

### 4.12. `psychologist_earnings` *(Diperbarui v2.0.0 — Split `70/30` + Catatan PPh 21)*
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID ledger |
| `session_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES counseling_sessions(id)` | 1 entri per sesi |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Mitra penerima hak |
| `payout_id` | `UUID` | `NULLABLE`, `REFERENCES psychologist_payouts(id)` | Batch pencairan terkait |
| `net_price_idr` | `NUMERIC(12,2)` | `NOT NULL` | Harga bersih per sesi pasca diskon bundling |
| `share_percentage` | `NUMERIC(5,2)` | `NOT NULL`, `DEFAULT 70.00` | **`70.00`** (70% Mitra / 30% Platform) |
| `psychologist_share_idr` | `NUMERIC(12,2)` | `NOT NULL` | Hak bruto mitra (`net_price_idr × 70%`) |
| `platform_fee_idr` | `NUMERIC(12,2)` | `NOT NULL` | Porsi platform (`net_price_idr × 30%`) |
| `estimated_pph21_idr` | `NUMERIC(12,2)` | `NULLABLE`, `DEFAULT 0` | **[BARU v2]** Estimasi PPh 21 Tenaga Ahli `2,5%` efektif (PMK 168/2023) khusus `psychologist` |
| `status` | `earning_status` | `NOT NULL`, `DEFAULT 'pending'` | UI Pendapatan memfilter baris sesi selesai (`available`, `requested`, `processing`, `paid_out`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pencatatan |

### 4.13. `mood_logs`
*(Struktur tabel tetap sama; keterangan label 5 skala diselaraskan dengan `MoodFaceSvg`: `1` = Berat, `2` = Lelah, `3` = Netral, `4` = Baik, `5` = Segar; maks. 3 `trigger_tags`.)*

---

## 5. Checklist Migrasi untuk Tim Backend / DB (Tanpa Mengubah Kode Lama secara Mendadak)

- [ ] Tambahkan 4 enum baru (`provider_type`, `experience_tier`, `counseling_tier`, `license_type`).
- [ ] Alter `profiles`: tambah `emergency_contact_name`, `emergency_contact_relation`, `emergency_contact_phone`.
- [ ] Alter `psychologist_profiles`: tambah kolom dual-tier, ubah `sipp_number` jadi nullable + partial unique index + check constraint konsistensi izin & maks. 3 `approach_slugs`.
- [ ] Buat bucket Supabase Storage `practitioner-avatars` untuk fitur upload foto profil mandiri.
- [ ] Update `counseling_packages`: tambah `pricing_tier`, `provider_type`, `experience_range`; ubah check diskon ke `(0, 10, 15)` dan jalankan seed 27 baris harga flat (`59000` / `179000` / `249000`).
- [ ] Buat tabel `dass21_submissions` + aktifkan **RLS ketat** + RPC boolean `get_dass21_status(session_id)` untuk role `client`.
- [ ] Buat tabel `practitioner_reviews` + view `public_practitioner_reviews` (tanpa `user_id`).
- [ ] Update default `psychologist_earnings.share_percentage` → `70.00` dan tambah kolom opsional `estimated_pph21_idr`.
- [ ] Pastikan endpoint pembayaran Midtrans aktif untuk kanal **`QRIS`** dan webhook memverifikasi signature key Midtrans.
