# Entity Relationship Diagram (ERD) & Database Schema — Humind

> **Dokumen Referensi:** [PRD.md](PRD.md) v1.6.0  
> **Target Rilis:** MVP Fase 1 (Web-First, Mobile-Responsive, PWA-Ready)  
> **Database Engine:** PostgreSQL 15+ (Supabase Native + Row-Level Security)  
> **Catatan Durasi:** Sesi konseling dikunci **`50 menit`** (jeda buffer minimal **`15 menit`**). *Panic Grounding / Box Breathing* adalah fitur relaksasi mandiri berdurasi **`60 detik`** dan tidak dicatat sebagai sesi konseling.

---

## 1. Visual Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    %% Profil & Autentikasi
    AUTH_USERS ||--|| PROFILES : "extends (1:1)"
    PROFILES ||--o| PSYCHOLOGIST_PROFILES : "has psychologist role (0..1)"
    PROFILES ||--o{ COUNSELING_ORDERS : "orders packages"
    PROFILES ||--o{ MOOD_LOGS : "logs daily emotion"
    PROFILES ||--o{ CHAT_MESSAGES : "sends messages"

    %% Psikolog, Spesialisasi & Jadwal Praktik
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

    %% Transaksi & Pemesanan
    COUNSELING_PACKAGES ||--o{ COUNSELING_ORDERS : "selected in"
    COUNSELING_ORDERS ||--o{ TRANSACTIONS : "billed via"
    COUNSELING_ORDERS ||--o{ COUNSELING_SESSIONS : "allocates quota to"

    %% Ruang Konseling & Interaksi
    COUNSELING_SESSIONS ||--o| SESSION_SUMMARIES : "documented for client (1:1)"
    COUNSELING_SESSIONS ||--o| PRIVATE_CLINICAL_NOTES : "documented privately (1:1)"
    COUNSELING_SESSIONS ||--o| PSYCHOLOGIST_EARNINGS : "generates earning (1:1)"
    COUNSELING_SESSIONS ||--o{ CHAT_MESSAGES : "contains encrypted chats"
    PSYCHOLOGIST_PAYOUTS ||--o{ PSYCHOLOGIST_EARNINGS : "batches settled rows"

    PROFILES {
        uuid id PK "FK auth.users.id"
        text email UK "Email resmi pengguna"
        text legal_full_name "Nama legal (administrasi/hukum)"
        text alias_name "Nama samaran (Mode Curhat Anonim)"
        text phone_number "Nomor kontak darurat"
        user_role role "client | psychologist | admin"
        timestamptz created_at
        timestamptz updated_at
    }

    PSYCHOLOGIST_PROFILES {
        uuid id PK "UUID psikolog"
        uuid user_id FK "UK -> profiles.id"
        text full_name_with_title "Nama lengkap + M.Psi., Psikolog"
        text sipp_number UK "Nomor SIPP aktif (Wajib)"
        date sipp_expires_at "Masa berlaku SIPP (pengingat H-60)"
        text sipp_document_url "Dokumen SIPP privat (khusus admin)"
        psychologist_verification_status verification_status "pending | verified | expired | suspended"
        text clinical_role "Contoh: Psikolog Klinis"
        text approach "Pendekatan terapi (CBT, ACT, dll.)"
        text languages "Bahasa sesi (ID, ID/EN)"
        jsonb supported_methods "Array ['chat','call','video']"
        text bio_summary "Ringkasan pengalaman faktual"
        text avatar_url "Foto profil non-medis"
        int years_of_experience "Lama praktik (tahun)"
        boolean is_active "Toggle Menerima Klien / Jeda oleh psikolog"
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
        time start_time "Jam mulai (diatur psikolog)"
        time end_time "start_time + 50 menit"
        boolean is_active "Slot dibuka / ditutup psikolog"
    }

    COUNSELING_PACKAGES {
        uuid id PK "UUID paket terstandar"
        counseling_method counseling_method "chat | call | video"
        int session_count "1 | 2 | 4 sesi"
        int duration_minutes "Terkunci 50 menit"
        numeric original_price_idr "Harga normal sebelum diskon"
        numeric discount_percentage "Diskon bundling (0%, 10%, 20%)"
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
        text payment_gateway_ref "Invoice ID Payment Gateway"
        text payment_method "QRIS | VA_BCA | VA_MANDIRI dll."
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
        date scheduled_date "Tanggal pilihan dari slot psikolog"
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
        int internal_feedback_score "Opsional evaluasi internal (non-publik)"
        text internal_feedback_note "Catatan evaluasi internal (non-publik)"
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
        text reference_number "Opsional SIPP / kode order"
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
        numeric share_percentage "Estimasi awal 80% (OQ-10 TBD)"
        numeric psychologist_share_idr "Hak bersih psikolog"
        numeric platform_fee_idr "Porsi platform"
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
        int mood_score "Skala 1 s/d 5"
        jsonb trigger_tags "Array maks. 3 tag pemicu"
        boolean habit_water "Opsional checklist air 2L"
        boolean habit_screen_break "Opsional rehat layar 15m"
        boolean habit_breathing "Opsional napas 60 detik"
        text notes "Catatan reflektif singkat"
        timestamptz logged_at "Waktu check-in"
    }
```

---

## 2. Pemetaan Aturan Bisnis PRD ke Integritas Database

| Modul PRD | Aturan Bisnis | Implementasi Tabel / Kolom | Constraint & Validasi |
| :--- | :--- | :--- | :--- |
| **Mode Curhat Anonim** | Pemisahan identitas legal vs ruang sesi; psikolog hanya melihat alias saat mode anonim aktif. | `profiles.legal_full_name`, `profiles.alias_name`, `counseling_sessions.identity_mode`, `client_display_name` | Snapshot `client_display_name` diisi `alias_name` bila `identity_mode = 'anonymous'`. |
| **Direktori SIPP & Etika** | Wajib SIPP aktif; info faktual tanpa rating/ulasan publik; 6 kategori isu mahasiswa. | `psychologist_profiles.sipp_number`, `specialties.slug`, `psychologist_specialties` | `sipp_number UNIQUE NOT NULL`. Tanpa kolom rating/review publik. |
| **Kepemilikan Jadwal** | **Psikolog** membuka jadwal praktik rutin; **klien** hanya memilih tanggal & slot kosong yang tersedia. | `psychologist_schedules` (`day_of_week`, `start_time`, `end_time`, `is_active`) | `CHECK (day_of_week BETWEEN 1 AND 7)`, jeda minimal `15 menit` antar-slot aktif per psikolog di validasi API/trigger, lead time booking minimal `2 jam`. |
| **Kalkulator Layanan (`50 menit`)** | Tarif terpisah dari profil psikolog; durasi tetap `50 menit`; metode `chat`/`call`/`video`; `1/2/4` sesi. | `counseling_packages` | `CHECK (duration_minutes = 50)`, `CHECK (session_count IN (1, 2, 4))`, `discount_percentage` `0%`, `10%`, `20%`. |
| **Kuota Multi-Sesi** | Paket `2` & `4` sesi menyimpan sisa kuota untuk dijadwalkan di **Jadwal Saya**. | `counseling_orders.total_sessions`, `used_sessions`, `remaining_sessions` | `CHECK (used_sessions + remaining_sessions = total_sessions)`. |
| **Anti Double-Booking & Hold 15m** | Satu slot psikolog hanya dapat dipesan 1 klien; slot dikunci `15 menit` saat checkout. | `counseling_sessions.lock_expires_at`, `session_status` | `CONSTRAINT uq_psychologist_slot UNIQUE (psychologist_id, scheduled_date, start_time)`. *(Job pembersih melepaskan baris `locked` yang melewati `lock_expires_at`.)* |
| **Informed Consent** | Persetujuan konseling non-medis wajib sebelum konfirmasi booking. | `counseling_sessions.informed_consent_accepted_at` | `NOT NULL` saat order dibuat. |
| **Payment Gateway** | Batas bayar `15 menit`, konfirmasi wajib via webhook. | `transactions.expires_at`, `payment_status`, `raw_response` | `expires_at = NOW() + INTERVAL '15 minutes'`. |
| **Ruang Sesi & Krisis** | Countdown `50 menit`, chat terenkripsi, rujukan krisis akut (2 langkah, tanpa memutus sesi), `no_show`, dan rangkuman pasca-sesi. | `counseling_sessions.webrtc_room_id`, `is_crisis_alert`, `no_show_note`, `chat_messages.message_body_enc`, `session_summaries` | `is_crisis_alert = true` menyematkan kartu SEJIWA `119 ext 8`. `session_summaries.session_id UNIQUE`. |
| **Catatan Klinis Privat** | Dokumentasi klinis internal terpisah dari rangkuman klien; hanya dapat dibaca psikolog terkait. | `private_clinical_notes` (`observation_enc`, `clinical_hypothesis_enc`, `risk_level`, `next_session_focus_enc`) | `RLS`: `auth.uid()` wajib cocok dengan pemilik `psychologist_profiles.user_id`. **Ditolak mutlak** untuk role `client`. |
| **Verifikasi & Masa Berlaku SIPP** | Memisahkan status legal admin dari toggle jeda psikolog; auto-hide bila kedaluwarsa. | `psychologist_profiles.verification_status`, `sipp_expires_at`, `is_active` | Direktori publik memfilter `verification_status = 'verified' AND is_active = true`. |
| **Tiket Koordinasi Admin** | Jalur langsung pengajuan pembaruan SIPP, reschedule darurat, kendala teknis, dan ubah rekening. | `psychologist_support_tickets` (`ADM-YYYYMM-XXX`) | `ticket_number UNIQUE NOT NULL`. |
| **Pendapatan & Pencairan *On-Demand*** | Hak psikolog dihitung per sesi selesai dari harga bersih pasca diskon; bebas tarik kapan saja (min. `Rp100.000`). | `psychologist_payout_accounts`, `psychologist_earnings`, `psychologist_payouts` | `CHECK (amount_idr >= 100000)`. `session_id UNIQUE` pada `psychologist_earnings`. |
| **Daily Mood Tracker** | Check-in `< 15 detik` (tanpa login disimpan di `localStorage`, tersinkron ke DB saat login). | `mood_logs.mood_score`, `trigger_tags`, `notes` | `CHECK (mood_score BETWEEN 1 AND 5)`, `trigger_tags JSONB`. |

---

## 3. Tipe Enum PostgreSQL

```sql
CREATE TYPE user_role AS ENUM ('client', 'psychologist', 'admin');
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

---

## 4. Kamus Data (Data Dictionary)

### 4.1. `profiles`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `REFERENCES auth.users(id)` | ID pengguna Supabase Auth |
| `email` | `TEXT` | `UNIQUE`, `NOT NULL` | Alamat email aktif |
| `legal_full_name` | `TEXT` | `NOT NULL` | Nama lengkap legal (tidak tampil saat anonim) |
| `alias_name` | `TEXT` | `NULLABLE` | Nama samaran untuk Mode Curhat Anonim |
| `phone_number` | `TEXT` | `NULLABLE` | Nomor telepon / kontak darurat |
| `role` | `user_role` | `NOT NULL`, `DEFAULT 'client'` | `'client'`, `'psychologist'`, atau `'admin'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembuatan akun |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembaruan profil |

### 4.2. `psychologist_profiles`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID entitas psikolog |
| `user_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES profiles(id)` | Tautan ke akun `profiles` |
| `full_name_with_title` | `TEXT` | `NOT NULL` | Contoh: *Nadia Larasati, M.Psi., Psikolog* |
| `sipp_number` | `TEXT` | `UNIQUE`, `NOT NULL` | Nomor SIPP aktif terverifikasi |
| `clinical_role` | `TEXT` | `NOT NULL`, `DEFAULT 'Psikolog Klinis'` | Peran profesi |
| `approach` | `TEXT` | `NULLABLE` | Contoh: *Pendekatan CBT & Mindfulness* |
| `languages` | `TEXT` | `NOT NULL`, `DEFAULT 'ID'` | Bahasa layanan (`ID`, `ID / EN`) |
| `supported_methods` | `JSONB` | `NOT NULL`, `DEFAULT '["chat","video"]'::jsonb` | Metode aktif: `chat`, `call`, `video` |
| `bio_summary` | `TEXT` | `NULLABLE` | Biografi faktual tanpa klaim berlebihan |
| `avatar_url` | `TEXT` | `NULLABLE` | URL foto profil non-medis |
| `years_of_experience` | `INT` | `NOT NULL`, `DEFAULT 0` | Lama pengalaman praktik (tahun) |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Kesiapan menerima klien baru |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu profil dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu profil diubah |

> **Catatan Etika:** Kolom `rating_avg` dan `total_reviews` sengaja **tidak** digunakan pada profil publik menunggu validasi final Kode Etik Psikologi bersama praktisi / HIMPSI.

### 4.3. `specialties` & `psychologist_specialties`
| Kolom (`specialties`) | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID spesialisasi |
| `slug` | `TEXT` | `UNIQUE`, `NOT NULL` | Slug URL |
| `display_name` | `TEXT` | `NOT NULL` | Label bahasa manusia |
| `description` | `TEXT` | `NULLABLE` | Deskripsi singkat isu |

**Seed Wajib (6 Slug Master):**
1. `burnout-tugas` — Burnout Tugas & Akademik
2. `insomnia-overthinking` — Insomnia & Overthinking
3. `krisis-arah-karir` — Krisis Arah Karir
4. `insecurity-krisis-pd` — Insecurity & Krisis PD
5. `toxic-circle` — Toxic Circle & Relasi
6. `kecemasan-finansial` — Kecemasan Finansial

Pivot `psychologist_specialties`: `(psychologist_id, specialty_id)` sebagai composite `PRIMARY KEY`.

### 4.4. `psychologist_schedules`
*Jadwal praktik rutin mingguan yang dibuka dan dikelola oleh **aktor psikolog**.*

| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID slot template |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog pemilik jadwal |
| `day_of_week` | `INT` | `NOT NULL`, `CHECK (day_of_week BETWEEN 1 AND 7)` | `1` = Senin s/d `7` = Minggu |
| `start_time` | `TIME` | `NOT NULL` | Jam mulai sesi (WIB) |
| `end_time` | `TIME` | `NOT NULL` | Jam berakhir (`start_time + 50 menit`) |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Slot dibuka/ditutup psikolog |

> **Validasi Layanan:** Antar slot aktif milik psikolog yang sama pada `day_of_week` yang sama wajib memiliki jeda (*buffer time*) minimal **`15 menit`**. Klien hanya dapat memilih slot dengan `start_time` ≥ `NOW() + 2 jam` dan belum terisi di `counseling_sessions`.

### 4.5. `counseling_packages`
*Paket layanan terstandar (`50 menit` terkunci) dengan diskon bundling otomatis.*

| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID paket |
| `counseling_method` | `counseling_method` | `NOT NULL` | `'chat'`, `'call'`, `'video'` |
| `session_count` | `INT` | `NOT NULL`, `CHECK (session_count IN (1, 2, 4))` | Jumlah sesi |
| `duration_minutes` | `INT` | `NOT NULL`, `DEFAULT 50`, `CHECK (duration_minutes = 50)` | Durasi terkunci `50 menit` |
| `original_price_idr` | `NUMERIC(12,2)` | `NOT NULL` | Harga normal (coret bila bundling) |
| `discount_percentage` | `NUMERIC(5,2)` | `NOT NULL`, `DEFAULT 0.00` | Diskon (`0`, `10`, `20`) |
| `final_price_idr` | `NUMERIC(12,2)` | `NOT NULL` | Total bayar final |
| `is_active` | `BOOLEAN` | `NOT NULL`, `DEFAULT true` | Status ketersediaan |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat |

**Seed Estimasi Awal Paket (selaras dengan `frontend/src/data/specialties.js`):**

| Metode | 1 Sesi (0%) | 2 Sesi (10%) | 4 Sesi (20%) |
| :--- | :---: | :---: | :---: |
| `chat` (`50m`) | `50000` | `100000` → **`90000`** | `200000` → **`160000`** |
| `call` (`50m`) | `80000` | `160000` → **`144000`** | `320000` → **`256000`** |
| `video` (`50m`) | `100000` | `200000` → **`180000`** | `400000` → **`320000`** |

*(Estimasi awal sebelum finalisasi model finansial Humind.)*

### 4.6. `counseling_orders`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID order |
| `order_number` | `TEXT` | `UNIQUE`, `NOT NULL` | Format: `ORD-YYYYMM-XXXX` |
| `user_id` | `UUID` | `NOT NULL`, `REFERENCES profiles(id)` | Akun pembeli |
| `package_id` | `UUID` | `NOT NULL`, `REFERENCES counseling_packages(id)` | Paket terpilih |
| `total_sessions` | `INT` | `NOT NULL`, `CHECK (total_sessions IN (1, 2, 4))` | Total kuota sesi |
| `used_sessions` | `INT` | `NOT NULL`, `DEFAULT 0` | Sesi sudah dijadwalkan/selesai |
| `remaining_sessions` | `INT` | `NOT NULL` | Sisa kuota aktif |
| `order_status` | `order_status` | `NOT NULL`, `DEFAULT 'pending_payment'` | Status order |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu order |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembaruan |
| *Constraint Khusus* | `CHECK` | `(used_sessions + remaining_sessions = total_sessions)` | Konsistensi kuota |

### 4.7. `transactions`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID transaksi |
| `order_id` | `UUID` | `NOT NULL`, `REFERENCES counseling_orders(id)` | Order terkait |
| `payment_gateway_ref` | `TEXT` | `NULLABLE` | Invoice ID dari gateway |
| `payment_method` | `TEXT` | `NOT NULL` | `QRIS`, `VA_BCA`, `VA_MANDIRI`, dll. |
| `gross_amount_idr` | `NUMERIC(12,2)` | `NOT NULL` | Nominal tagihan |
| `payment_status` | `payment_status` | `NOT NULL`, `DEFAULT 'pending'` | Status pembayaran |
| `payment_url` | `TEXT` | `NULLABLE` | Tautan pembayaran eksternal |
| `qr_payload` | `TEXT` | `NULLABLE` | Payload QRIS dinamis |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | Batas bayar (`NOW() + 15 menit`) |
| `paid_at` | `TIMESTAMPTZ` | `NULLABLE` | Waktu callback sukses |
| `raw_response` | `JSONB` | `NULLABLE` | Log respons webhook |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu diubah |

### 4.8. `counseling_sessions`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID sesi |
| `order_id` | `UUID` | `NOT NULL`, `REFERENCES counseling_orders(id)` | Order asal |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog terpilih |
| `session_number` | `INT` | `NOT NULL`, `DEFAULT 1` | Sesi ke-1 s/d 4 |
| `scheduled_date` | `DATE` | `NOT NULL` | Tanggal konseling |
| `start_time` | `TIME` | `NOT NULL` | Jam mulai (dari slot psikolog) |
| `end_time` | `TIME` | `NOT NULL` | Jam berakhir (`start_time + 50 menit`) |
| `identity_mode` | `identity_mode` | `NOT NULL`, `DEFAULT 'anonymous'` | `'real_name'` atau `'anonymous'` |
| `client_display_name` | `TEXT` | `NOT NULL` | Snapshot nama tampil di ruang sesi |
| `informed_consent_accepted_at` | `TIMESTAMPTZ` | `NOT NULL` | Timestamp persetujuan *Informed Consent* |
| `session_status` | `session_status` | `NOT NULL`, `DEFAULT 'locked'` | Status siklus sesi |
| `lock_expires_at` | `TIMESTAMPTZ` | `NULLABLE` | Batas hold slot `15 menit` |
| `webrtc_room_id` | `TEXT` | `UNIQUE`, `NULLABLE` | ID ruang WebRTC |
| `internal_feedback_score` | `INT` | `NULLABLE`, `CHECK (internal_feedback_score BETWEEN 1 AND 5)` | Evaluasi mutu internal (non-publik) |
| `internal_feedback_note` | `TEXT` | `NULLABLE` | Masukan internal (non-publik) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu diubah |
| *Constraint Khusus* | `UNIQUE` | `(psychologist_id, scheduled_date, start_time)` | **Pencegahan mutlak double-booking** |

### 4.9. `session_summaries`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID rangkuman |
| `session_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES counseling_sessions(id)` | 1 rangkuman per sesi |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog penulis |
| `key_takeaways` | `TEXT` | `NOT NULL` | Poin utama hasil konseling |
| `action_plan` | `TEXT` | `NOT NULL` | Rencana aksi pemulihan |
| `coping_homework` | `TEXT` | `NULLABLE` | Latihan mandiri |
| `recommended_follow_up` | `BOOLEAN` | `NOT NULL`, `DEFAULT false` | Saran tindak lanjut |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu dibuat |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu diubah |

### 4.10. `chat_messages`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID pesan |
| `session_id` | `UUID` | `NOT NULL`, `REFERENCES counseling_sessions(id)` | Sesi terkait |
| `sender_id` | `UUID` | `NOT NULL`, `REFERENCES profiles(id)` | Pengirim (klien atau psikolog) |
| `message_body_enc` | `TEXT` | `NOT NULL` | Payload pesan terenkripsi |
| `is_crisis_alert` | `BOOLEAN` | `NOT NULL`, `DEFAULT false` | Flag eskalasi darurat SEJIWA `119 ext 8` |
| `sent_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu kirim |

### 4.11. `mood_logs`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID catatan mood |
| `user_id` | `UUID` | `NOT NULL`, `REFERENCES profiles(id)` | Pemilik catatan |
| `mood_score` | `INT` | `NOT NULL`, `CHECK (mood_score BETWEEN 1 AND 5)` | Skala `1` (Berat) s/d `5` (Tenang/Stabil) |
| `trigger_tags` | `JSONB` | `NOT NULL`, `DEFAULT '[]'::jsonb` | Array tag pemicu (maks. 3 di UI) |
| `habit_water` | `BOOLEAN` | `DEFAULT false` | Opsional checklist air 2L |
| `habit_screen_break` | `BOOLEAN` | `DEFAULT false` | Opsional rehat layar 15m |
| `habit_breathing` | `BOOLEAN` | `DEFAULT false` | Opsional latihan napas `60 detik` |
| `notes` | `TEXT` | `NULLABLE` | Catatan reflektif singkat |
| `logged_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu check-in |

### 4.12. `private_clinical_notes`
*Catatan klinis internal khusus psikolog (terenkripsi at rest, **tidak pernah ditampilkan ke klien**).*

| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID catatan privat |
| `session_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES counseling_sessions(id)` | 1 catatan privat per sesi |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog pemilik catatan |
| `risk_level` | `clinical_risk_level` | `NOT NULL`, `DEFAULT 'low'` | `'low'`, `'moderate'`, atau `'high'` |
| `observation_enc` | `TEXT` | `NULLABLE` | Observasi klinis & afek (terenkripsi) |
| `clinical_hypothesis_enc` | `TEXT` | `NULLABLE` | Hipotesis & catatan intervensi (terenkripsi) |
| `next_session_focus_enc` | `TEXT` | `NULLABLE` | Fokus sesi lanjutan (terenkripsi) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembaruan terakhir |

### 4.13. `psychologist_support_tickets`
*Tiket koordinasi langsung dari Portal Praktisi ke Tim Admin Humind.*

| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID tiket |
| `ticket_number` | `TEXT` | `UNIQUE`, `NOT NULL` | Format: `ADM-YYYYMM-XXX` |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog pengirim |
| `topic` | `TEXT` | `NOT NULL` | `sipp`, `emergency_reschedule`, `technical`, `payout`, `other` |
| `subject` | `TEXT` | `NOT NULL` | Subjek singkat |
| `message` | `TEXT` | `NOT NULL` | Detail permintaan |
| `reference_number` | `TEXT` | `NULLABLE` | Nomor SIPP atau kode order terkait |
| `status` | `support_ticket_status` | `NOT NULL`, `DEFAULT 'pending'` | Status tindak lanjut |
| `admin_note` | `TEXT` | `NULLABLE` | Catatan/tanggapan admin |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pengajuan |

### 4.14. `psychologist_payout_accounts`
*Rekening bank tujuan pencairan dana milik psikolog mitra.*

| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID rekening |
| `psychologist_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES psychologist_profiles(id)` | 1 rekening aktif per psikolog |
| `bank_name` | `TEXT` | `NOT NULL` | Nama bank tujuan (BCA, Mandiri, BRI, BNI, dll.) |
| `account_number_enc` | `TEXT` | `NOT NULL` | Nomor rekening terenkripsi |
| `account_holder_name` | `TEXT` | `NOT NULL` | Nama pemilik rekening sesuai buku tabungan |
| `verified` | `BOOLEAN` | `NOT NULL`, `DEFAULT false` | Diverifikasi admin (termasuk saat ubah rekening) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pembaruan |

### 4.15. `psychologist_earnings` & `psychologist_payouts`
*Ledger hak pendapatan per sesi (`OQ-10` estimasi awal 80/20 TBD) dan riwayat pencairan on-demand.*

| Kolom (`psychologist_earnings`) | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID ledger |
| `session_id` | `UUID` | `UNIQUE`, `NOT NULL`, `REFERENCES counseling_sessions(id)` | 1 entri per sesi |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog penerima hak |
| `payout_id` | `UUID` | `NULLABLE`, `REFERENCES psychologist_payouts(id)` | Batch pencairan terkait |
| `net_price_idr` | `NUMERIC(12,2)` | `NOT NULL` | Harga bersih per sesi pasca diskon bundling |
| `share_percentage` | `NUMERIC(5,2)` | `NOT NULL`, `DEFAULT 80.00` | Persentase bagi hasil (`OQ-10` TBD) |
| `psychologist_share_idr` | `NUMERIC(12,2)` | `NOT NULL` | Nominal hak psikolog |
| `platform_fee_idr` | `NUMERIC(12,2)` | `NOT NULL` | Nominal porsi platform |
| `status` | `earning_status` | `NOT NULL`, `DEFAULT 'pending'` | `pending` → `holding` → `available` → `requested` → `paid_out` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pencatatan |

| Kolom (`psychologist_payouts`) | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ID pencairan |
| `payout_number` | `TEXT` | `UNIQUE`, `NOT NULL` | Format: `PAY-YYYYMM-XXX` |
| `psychologist_id` | `UUID` | `NOT NULL`, `REFERENCES psychologist_profiles(id)` | Psikolog pemohon |
| `amount_idr` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (amount_idr >= 100000)` | Nominal pencairan (min. `Rp100.000`) |
| `status` | `payout_status` | `NOT NULL`, `DEFAULT 'requested'` | `requested`, `processing`, `paid_out`, `rejected` |
| `transfer_ref` | `TEXT` | `NULLABLE` | Nomor referensi bukti transfer |
| `admin_note` | `TEXT` | `NULLABLE` | Catatan tim finance |
| `requested_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | Waktu pengajuan oleh psikolog |
| `paid_at` | `TIMESTAMPTZ` | `NULLABLE` | Waktu transfer selesai |
