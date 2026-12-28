# Humind Backend REST API (`/api/v1`)

Backend mandiri (*headless JSON REST API*) untuk platform telekonseling **Humind** menggunakan **Node.js (LTS) + Express.js (ES Modules) + Supabase (PostgreSQL & Auth)**. Siap dipakai oleh **Website React** maupun **Aplikasi Mobile (React Native / Expo)**.

---

## 1. Prasyarat
- **Node.js LTS** (v20+ — perangkat Anda sudah terinstal v24.14.0)
- **Project Supabase** yang sudah dimigrasi menggunakan skrip SQL di [`../database/`](../database/schemas/README.md)
- **Postman** (opsional, untuk tes endpoint)

## 2. Langkah Menjalankan (Untuk Pemula)

### Langkah A — Migrasi Database ke Supabase
Jalankan file migrasi SQL berikut secara berurutan di **SQL Editor** Supabase (semuanya *idempotent*, aman dijalankan ulang):
1. `001_extensions_and_enums.sql`
2. `002_core_tables.sql`
3. `003_functions_triggers_indexes.sql`
4. `004_rls_policies.sql`
5. `005_seed_master_data.sql`
6. **`006_v2_upgrade.sql`** *(upgrade v2.0.0: dual-tier praktisi, tarif flat & diskon `0/10/15%`, DASS-21 RLS ketat, ulasan inisial saja, bagi hasil `70/30`)*

> **Opsional (Foto Profil Praktisi):** Di **Supabase Dashboard → Storage**, buat bucket publik baru bernama **`practitioner-avatars`**.

### Langkah B — Install Dependencies
Buka terminal di folder `Humind/backend`, lalu jalankan:
```bash
npm install
```

### Langkah C — Siapkan File `.env`
Salin `.env.example` menjadi `.env`:
```bash
copy .env.example .env
```
Lalu buka `.env` di editor Anda dan isi nilai berikut (JANGAN pernah di-commit ke Git atau dikirim ke chat):
- `SUPABASE_URL`: URL project Supabase Anda.
- `SUPABASE_ANON_KEY`: Publishable key (`sb_publishable_...`) atau anon key dari **Project Settings → API**.
- `SUPABASE_SERVICE_ROLE_KEY`: Secret key (`sb_secret_...`) atau service role key dari **Project Settings → API** *(khusus backend, jangan pernah ditaruh di frontend/mobile!)*.
- `DATA_ENCRYPTION_KEY`: Generate kunci 64 karakter hex dengan perintah:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `PAYMENT_PROVIDER`: pilih `mock` (default lokal tanpa akun payment) atau `midtrans`.
- `PAYMENT_WEBHOOK_SECRET`: string acak minimal 16 karakter (wajib saat `PAYMENT_PROVIDER=mock`).
- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`: opsional saat server start, wajib diisi di `.env` saat menggunakan fitur Call/Video Call LiveKit.
- `REVENUE_SHARE_PERCENT`: default `70` (70% Mitra / 30% Platform sesuai PRD v2.0.0).

### Langkah D — Jalankan Server
```bash
npm run dev
```
Cek kesehatan server & koneksi database di browser atau Postman:
```text
GET http://localhost:5000/api/v1/health
```
Respon sukses akan menampilkan `"database": "connected"`.

---

## 3. Setup Midtrans Sandbox (Core API — QRIS)
1. Login ke Dashboard **Midtrans Sandbox** (`https://dashboard.sandbox.midtrans.com/`).
2. Buka **Settings → Access Keys**, salin ke file `backend/.env` lokal Anda:
   ```env
   PAYMENT_PROVIDER=midtrans
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
   MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
   MIDTRANS_IS_PRODUCTION=false
   ```
3. Pastikan metode pembayaran **QRIS / GoPay** aktif di menu **Settings → Payment Methods**.
4. **Catatan Webhook Lokal (ngrok / Tunnel):**
   - Midtrans tidak bisa mengirim notifikasi langsung ke `http://localhost:5000`.
   - Jalankan ngrok di terminal terpisah:
     ```bash
     ngrok http 5000
     ```
   - Ambil URL HTTPS dari ngrok (contoh: `https://abc123.ngrok-free.app`), lalu tempel ke Dashboard Midtrans **Settings → Configuration → Payment Notification URL**:
     ```text
     https://abc123.ngrok-free.app/api/v1/payments/webhook
     ```
   - Backend otomatis memverifikasi `signature_key` **SHA-512** resmi Midtrans (`order_id + status_code + gross_amount + serverKey`).
   - Saat server sudah di-deploy, ganti URL notifikasi tersebut ke domain backend produksi Anda.

---

## 4. Setup LiveKit Cloud (Call & Video Call)
1. Daftar akun gratis di **LiveKit Cloud** (`https://cloud.livekit.io`, paket **Build / Free** tanpa kartu kredit).
2. Buat 1 project baru → buka **Settings → Keys** → klik buat API Key baru.
3. Isi 3 nilai ini di file `backend/.env` lokal Anda:
   ```env
   LIVEKIT_URL=wss://nama-project.livekit.cloud
   LIVEKIT_API_KEY=APIxxxx
   LIVEKIT_API_SECRET=xxxx
   ```
4. Backend menggunakan `webrtc_room_id` yang sudah ada untuk membentuk objek `call_info` otomatis pada sesi **`scheduled`** / **`ongoing`** (metode `call`/`video`):
   ```json
   {
     "provider": "livekit",
     "room_id": "room_counseling_...",
     "server_url": "wss://nama-project.livekit.cloud",
     "audio_only": false,
     "token_endpoint": "/api/v1/counseling/:id/call-token"
   }
   ```
5. Frontend memanggil **`POST /api/v1/counseling/:id/call-token`** untuk mendapatkan token JWT LiveKit (masa berlaku **60 menit**). Jika klien memakai Mode Anonim, nama tampil di ruang call otomatis memakai **alias**.

---

## 5. Pengujian dengan Postman
1. Buka Postman → **Import** kedua file dari folder `postman/`:
   - `postman/Humind_API.postman_collection.json`
   - `postman/Humind_Local.postman_environment.json`
2. Pilih environment **Humind Local** di pojok kanan atas Postman.
3. Mulai tes dari folder **01. Health & Publik** → **02. Auth & Profil** → lalu folder **07. Fitur v2.0.0 (Practitioners, DASS-21, Ulasan & Midtrans)**.
4. Untuk tes **POST Contoh Webhook Midtrans**, hitung `midtrans_signature_key` lokal di terminal (tanpa mengirim Server Key ke mana pun):
   ```bash
   node -e "const c=require('crypto'); console.log(c.createHash('sha512').update('ORDER_ID'+'200'+'179000.00'+'SERVER_KEY').digest('hex'))"
   ```

---

## 6. Checklist Variabel Environment Sebelum Deploy
- [ ] `NODE_ENV=production`
- [ ] `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` terisi key project produksi
- [ ] `CORS_ORIGINS` berisi domain frontend resmi (tanpa `*`)
- [ ] `DATA_ENCRYPTION_KEY` unik 64 karakter hex
- [ ] `PAYMENT_PROVIDER=midtrans` + key Midtrans sesuai mode (`MIDTRANS_IS_PRODUCTION=false` untuk staging/sandbox, `true` untuk produksi)
- [ ] `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` terisi dari LiveKit Cloud
- [ ] `REVENUE_SHARE_PERCENT=70`
- [ ] File `006_v2_upgrade.sql` sudah dijalankan di Supabase SQL Editor
