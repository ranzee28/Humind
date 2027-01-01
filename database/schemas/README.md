# Panduan Migrasi Database Humind ke Supabase

Semua file SQL di folder ini dirancang **idempotent** (aman dijalankan ulang tanpa `DROP TABLE`) dan diselaraskan dengan [PRD.md](../../PRD.md) v2.0.0, [database_skema.md](../../database_skema.md), serta struktur data aktual frontend & backend Humind.

## Urutan Eksekusi di Supabase SQL Editor

Buka Dashboard Supabase → **SQL Editor** → **New query**, lalu jalankan satu per satu secara berurutan:

1. [`../migrations/001_extensions_and_enums.sql`](../migrations/001_extensions_and_enums.sql) — ekstensi `pgcrypto` dan seluruh tipe `ENUM` dasar.
2. [`../migrations/002_core_tables.sql`](../migrations/002_core_tables.sql) — 18 tabel inti lengkap dengan constraint keamanan.
3. [`../migrations/003_functions_triggers_indexes.sql`](../migrations/003_functions_triggers_indexes.sql) — trigger `updated_at`, auto-create `profiles` (selalu memaksa `role = 'client'`), proteksi eskalasi privilege, helper RLS, partial unique index anti double-booking, dan index kinerja.
4. [`../migrations/004_rls_policies.sql`](../migrations/004_rls_policies.sql) — Row Level Security (RLS) pada seluruh tabel (termasuk isolasi mutlak `private_clinical_notes`).
5. [`../seeds/005_seed_master_data.sql`](../seeds/005_seed_master_data.sql) — master data awal v1.6.0 (6 spesialisasi + 9 paket tarif awal), **tanpa** akun atau password dummy.
6. [`../migrations/006_v2_upgrade.sql`](../migrations/006_v2_upgrade.sql) — upgrade non-destruktif ke v2.0.0: 4 ENUM baru, dual-tier `psychologist_profiles`, 27 paket tarif flat (`59.000` / `179.000` / `249.000`, diskon `0% / 10% / 15%`), tabel `dass21_submissions` + RPC `get_dass21_status`, tabel `practitioner_reviews` + view `public_practitioner_reviews`, serta bagi hasil default `70/30` (`estimated_pph21_idr`).

### Langkah Manual Tambahan (v2.0.0)

- Di Dashboard Supabase → **Storage**, buat bucket publik bernama **`practitioner-avatars`** untuk foto profil praktisi (`psychologist_profiles.avatar_url`), lalu pastikan policy akses upload-nya sesuai kebutuhan tim.

## Cara Mengaktifkan Akun Admin Pertama

1. Daftarkan 1 akun biasa lewat aplikasi / Postman (`POST /api/v1/auth/register`) atau menu **Authentication → Users** di Supabase Dashboard menggunakan email admin resmi tim Anda.
2. Di **SQL Editor**, promosikan akun tersebut menjadi `admin` (ganti email placeholder):

```sql
UPDATE public.profiles
SET role = 'admin', is_suspended = false
WHERE email = 'admin@humind.id';
```

3. Setelah punya 1 akun `admin`, seluruh onboarding akun **Psikolog Mitra** dapat dilakukan langsung lewat endpoint `POST /api/v1/admin/psychologists` (Opsi A — kurasi tertutup admin).

## Pengaturan Auth Supabase yang Perlu Dicek

- Masuk ke **Authentication → Sign In / Providers → Email**:
  - Jika **Confirm email** **dimatikan** (*off*): saat register, API langsung mengembalikan `access_token` (paling praktis untuk tes lokal & Postman).
  - Jika **Confirm email** **diaktifkan** (*on*): saat register, user wajib mengklik link verifikasi di email sebelum bisa login. Backend Humind sudah mendukung keduanya.
