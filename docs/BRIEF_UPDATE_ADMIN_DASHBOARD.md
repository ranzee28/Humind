# Brief Teknis Update Admin Dashboard — Humind (Frontend Only)

> **Scope:** Murni `frontend/` (**0 perubahan database** & **0 perubahan backend wajib**)  
> **Referensi Skema:** `database_skema.md` v2.0.0  
> **API Client Siap Pakai:** `adminApi`, `authApi`, dan `catalogApi` di `frontend/src/lib/humindApi.js`  
> **Diperbarui:** 2 Januari 2027

Seluruh endpoint REST API `/api/v1/admin/*` di backend dan wrapper `adminApi` di `frontend/src/lib/humindApi.js` **sudah tersedia dan siap dipakai**. Database Supabase (v2.0.0) juga sudah lengkap. Tugas ini fokus menyambungkan 7 halaman Admin eksisting ke API asli (menghapus data/tombol simulasi) dan menambahkan 4 halaman operasional baru agar Admin Panel memenuhi operasional platform secara penuh (termasuk tambah praktisi Psikolog & Konselor Sebaya langsung dari UI tanpa Postman).

---

## 1. Matriks Operasional & CRUD Admin Panel

| No | Modul Operasional | Operasi | Aksi Real ke Database | Helper di `frontend/src/lib/humindApi.js` |
| :-: | :--- | :---: | :--- | :--- |
| 1 | **Dashboard Ringkasan** | `R` | Pantau total klien, praktisi aktif/pending, distribusi sesi (`scheduled`, `ongoing`, `completed`, `no_show`, `cancelled`), omzet kotor, tiket bantuan terbuka, & payout pending. | `adminApi.getOverview()`, `adminApi.listSessions()` |
| 2 | **Praktisi (Psikolog & Konselor Sebaya)** | `C · R · U` | Tambah akun praktisi baru (Psikolog `0–4` / `5+` thn & Konselor Sebaya + spesialisasi), filter tier & status, verifikasi/suspend, edit nama/SIPP/masa berlaku, toggle `is_active`, & **verifikasi rekening bank**. *(Tanpa hard-delete demi histori sesi & payout.)* | `adminApi.listPsychologists()`, `adminApi.createPsychologist()`, `adminApi.verifyPsychologist()`, `adminApi.verifyPayoutAccount()` |
| 3 | **Pengguna (Klien)** | `R · U` | Daftar klien + pencarian/filter, **Detail Klien** (kontak darurat & jumlah order), serta **Suspend / Aktifkan** akun beserta alasan. *(Tanpa hard-delete demi UU PDP & histori transaksi.)* | `adminApi.listClients(query)`, `adminApi.getClientDetail(id)`, `adminApi.suspendClient(id, body)` |
| 4 | **Master Spesialisasi** | `C · R · U · D` | Full CRUD kategori topik masalah mahasiswa (`slug`, `tag`, `display_name`, `short_label`, `description`). | `catalogApi.getSpecialties()`, `adminApi.createSpecialty()`, `adminApi.updateSpecialty()`, `adminApi.deleteSpecialty()` |
| 5 | **Master Paket Tarif** | `C · R · U` | Lihat 27 paket tarif flat, tambah paket baru, ubah harga, diskon (`0 / 10 / 15%`), & toggle aktif/nonaktif per tier. *(Nonaktifkan alih-alih hapus agar order historis aman.)* | `catalogApi.getPackages()`, `adminApi.createPackage()`, `adminApi.updatePackage()` |
| 6 | **Pencairan Dana (Payout)** | `R · U` | Daftar pengajuan `PAY-YYYYMM-XXX`, proses status (`requested` → `processing` → `paid_out` / `rejected`) + input `transfer_ref` & `admin_note`. | `adminApi.listPayouts()`, `adminApi.updatePayout(id, body)` |
| 7 | **Tiket Bantuan Praktisi** | `R · U` | Daftar tiket `ADM-YYYYMM-XXX` (SIPP, reschedule darurat, teknis, payout), ubah status (`pending` → `in_progress` → `resolved`) + balasan `admin_note`. | `adminApi.listTickets()`, `adminApi.updateTicket(id, body)` |
| 8 | **Jadwal & Transaksi** | `R` | Monitoring real-time seluruh sesi & transaksi Midtrans QRIS + filter + pencarian + ekspor CSV. *(Bersihkan tombol simulasi lokal.)* | `adminApi.listSessions()`, `adminApi.listTransactions()` |
| 9 | **Laporan & Analitik** | `R` | Grafik pertumbuhan, ringkasan pendapatan, & tabel analitik dari **data asli database** (bukan angka dummy) + ekspor CSV. | Agregasi dari `getOverview`, `listClients`, `listSessions`, `listTransactions` |
| 10 | **Audit Log & Pengaturan Admin** | `R · U` | Log keamanan aksi admin (filter `action` + paginasi), serta ubah profil admin asli & ubah kata sandi asli. | `adminApi.listAuditLogs(query)`, `authApi.updateMe(body)`, `authApi.changePassword(body)` |

---

## 2. Daftar Perbaikan pada 7 Halaman Admin Eksisting

Lokasi: `frontend/src/features/admin/pages/`

### 2.1. `AdminPsychologistsPage.jsx` *(Prioritas Utama)*
- **Tambah tombol & modal "Tambah Praktisi Baru":**
  - Pilihan `provider_type`: `psychologist` (Psikolog) atau `counselor` (Konselor Sebaya).
  - Jika `psychologist`: tampilkan & wajibkan `sipp_number`, `license_type` (`SIPPK` / `SILP` / `SIPP`), `sipp_expires_at`, `experience_range` (`0-4` / `5+`), `years_of_experience`.
  - Jika `counselor`: sembunyikan kolom izin SIPP & pengalaman (dikirim `null` / tidak dikirim).
  - Pilihan multi-select `specialty_slugs` (min. 1, ambil dari `catalogApi.getSpecialties()`), `supported_methods` (`chat` / `call` / `video`), `approach_slugs` (maks. 3), `bio_summary`, dan `temporary_password` (min. 8 karakter).
  - Submit memanggil `adminApi.createPsychologist(payload)` lalu memuat ulang daftar praktisi.
- **Perbaiki `toggleAccount`:** saat ini hanya ubah state lokal (hilang saat refresh). Sambungkan ke `adminApi.verifyPsychologist(id, { verification_status, is_active: !isActive })`.
- **Tambah modal Edit Praktisi / SIPP:** untuk memperbarui `full_name_with_title`, `sipp_number`, `sipp_expires_at`, dan `verification_status` (`pending` / `verified` / `expired` / `suspended`).
- **Tambah fitur Verifikasi Rekening Bank:** data `psychologist_payout_accounts` (`bank_name`, `account_holder_name`, `account_number_last4`, `verified`) **sudah ikut dikembalikan** oleh `adminApi.listPsychologists()`. Tambahkan status rekening + tombol *Verifikasi / Batalkan Verifikasi* via `adminApi.verifyPayoutAccount(id, { verified })`.
- Tambahkan filter tier (`Semua` / `Psikolog` / `Konselor Sebaya`) dan tampilkan badge tier yang jelas.

### 2.2. `AdminDashboardPage.jsx`
- Hapus teks *"Informasi jadwal dari data simulasi"* dan hapus tampilan harga `price: 0` (`Rp 0`), ganti dengan informasi metode & nomor sesi (mis. `Sesi 1/1 · Video`).
- Tambahkan mapping status `ongoing` (*Sedang Berlangsung*) dan `no_show` (*Tidak Hadir*) pada `statusConfig` serta ringkasan distribusi sesi.
- Tampilkan ringkasan **Tiket Bantuan Terbuka** (`overview.open_support_tickets`) dan **Payout Pending** (`overview.pending_payouts`) yang sudah tersedia di `adminApi.getOverview()`, lengkap dengan link cepat ke `/admin/tickets` dan `/admin/payouts`.

### 2.3. `AdminUsersPage.jsx`
- **Hapus tombol simulasi palsu** (*Tambah User*, *Edit*, dan *Hapus* yang saat ini hanya mengubah state React lokal dan hilang saat reload), serta hapus filter role `Psikolog` (karena endpoint ini khusus daftar klien).
- **Tambah modal "Lihat Detail Klien":** memanggil `adminApi.getClientDetail(user.id)` untuk menampilkan nama legal, alias anonim, telepon, kontak darurat (`emergency_contact_*`), status suspend + alasan, dan total order.
- Pertahankan tombol **Suspend / Aktifkan** (`adminApi.suspendClient`) dengan modal konfirmasi yang menerima input alasan suspend opsional.

### 2.4. `AdminReportsPage.jsx`
- Hapus objek dummy `reportData` dan ganti seluruh perhitungan KPI, grafik batang, ringkasan pendapatan, serta tabel detail menggunakan **data asli** dari `adminApi.getOverview()`, `listClients()`, `listSessions()`, dan `listTransactions()`.
- Kelompokkan data berdasarkan tanggal `created_at` / `scheduled_date` sesuai pilihan periode (**7 Hari Terakhir**, **30 Hari Terakhir**, **12 Bulan Terakhir**), lalu pertahankan tombol **Ekspor CSV**.

### 2.5. `AdminSettingsPage.jsx`
- Sambungkan form **Profil Administrator** ke `authApi.updateMe({ legal_full_name, phone_number })` (buat input `email` menjadi `readOnly` karena perubahan email dikunci trigger database).
- Sambungkan form **Ubah Kata Sandi** ke `authApi.changePassword({ current_password, new_password })` (validasi minimal 6 karakter sesuai backend).
- Simpan preferensi tampilan (seperti `compactTable`) ke `localStorage`, hapus pesan simulasi palsu, dan ganti placeholder lama `admin@humind.id`.

### 2.6. `AdminSchedulesPage.jsx` & `AdminTransactionsPage.jsx`
- **Hapus tombol aksi palsu** (*Batalkan Jadwal*, *Tandai Selesai*, *Tandai Berhasil*, *Proses Pengembalian*) yang hanya mengubah state lokal tanpa API — ganti dengan keterangan bahwa status sesi dikendalikan praktisi dan status pembayaran diperbarui otomatis melalui webhook Midtrans.
- Tambahkan mapping status `ongoing` & `no_show` di `AdminSchedulesPage.jsx` dan pisahkan status `expired` dari `failed` di `AdminTransactionsPage.jsx`.
- Tambahkan tombol **Ekspor CSV** pada kedua halaman untuk rekap operasional.

---

## 3. Penambahan 4 Menu & Halaman Operasional Baru

Daftarkan menu baru pada sidebar `frontend/src/features/admin/layouts/AdminLayout.jsx` dan tambahkan lazy route di `frontend/src/routes/AppRoutes.jsx` (di dalam `<Route path="/admin">`):

### 3.1. Pencairan Dana (Payout) — `/admin/payouts`
- **File:** `frontend/src/features/admin/pages/AdminPayoutsPage.jsx`
- **Data:** `adminApi.listPayouts()`
- **Tampilan:** Tabel daftar pengajuan `PAY-YYYYMM-XXX` (nama praktisi, nominal IDR, bank & rekening `****last4`, status `requested` / `processing` / `paid_out` / `rejected`, waktu pengajuan & dibayar) + filter status.
- **Aksi:** Modal **Proses Payout** → pilih status (`processing`, `paid_out`, `rejected`), isi `transfer_ref` (referensi transfer bank) & `admin_note`, lalu submit ke `adminApi.updatePayout(id, payload)`.

### 3.2. Tiket Bantuan Praktisi — `/admin/tickets`
- **File:** `frontend/src/features/admin/pages/AdminTicketsPage.jsx`
- **Data:** `adminApi.listTickets()`
- **Tampilan:** Daftar tiket `ADM-YYYYMM-XXX` dengan filter topik (`sipp`, `emergency_reschedule`, `technical`, `payout`, `other`) dan status (`pending`, `in_progress`, `resolved`).
- **Aksi:** Modal **Tanggapi Tiket** → tampilkan detail pesan & nomor referensi, ubah status, dan simpan balasan `admin_note` via `adminApi.updateTicket(id, payload)`.

### 3.3. Master Spesialisasi & Paket Tarif — `/admin/catalog`
- **File:** `frontend/src/features/admin/pages/AdminCatalogPage.jsx` (2 Tab: **Spesialisasi** & **Paket Tarif**)
- **Tab Spesialisasi (Full CRUD):**
  - Baca dari `catalogApi.getSpecialties()`.
  - Modal **Tambah / Edit Spesialisasi** (`adminApi.createSpecialty` / `adminApi.updateSpecialty`) dan tombol **Hapus** dengan konfirmasi (`adminApi.deleteSpecialty`).
- **Tab Paket Tarif (CRU):**
  - Baca dari `catalogApi.getPackages()`, kelompokkan per `pricing_tier` (`counselor`, `psychologist`, `psychologist_experienced`).
  - Modal **Tambah Paket** (`adminApi.createPackage`) dan **Edit Paket** (`adminApi.updatePackage`: ubah `original_price_idr`, `discount_percentage` `0/10/15`, dan toggle `is_active`).

### 3.4. Audit Log Keamanan — `/admin/audit-logs`
- **File:** `frontend/src/features/admin/pages/AdminAuditLogsPage.jsx`
- **Data:** `adminApi.listAuditLogs({ page, limit, action })`
- **Tampilan:** Tabel log kronologis (waktu, nama & email admin aktor, `action` seperti `psychologist.create` / `payout.update`, `target_type`, `target_id`, `ip_address`), filter pencarian `action`, paginasi, dan tombol lihat detail JSON `metadata`.

---

## 4. Kontrak Payload Validasi Backend (`admin.validator.js`)

Pastikan field yang dikirim dari form frontend cocok dengan schema Zod di `backend/src/validators/admin.validator.js`:

### `POST /api/v1/admin/psychologists`
```json
{
  "email": "dimas.psikolog@example.com",
  "temporary_password": "Password123!",
  "full_name_with_title": "Dimas Pratama, M.Psi., Psikolog",
  "provider_type": "psychologist",
  "experience_range": "0-4",
  "license_type": "SIPP",
  "sipp_number": "SIPP-2026-0002",
  "sipp_expires_at": "2028-12-31",
  "verification_status": "verified",
  "years_of_experience": 3,
  "approach_slugs": ["cbt", "act"],
  "supported_methods": ["chat", "call", "video"],
  "bio_summary": "Fokus mendampingi mahasiswa menghadapi burnout akademik.",
  "specialty_slugs": ["burnout-tugas", "insomnia-overthinking"]
}
```
> **Aturan validasi penting:**
> - `temporary_password`: minimal **8 karakter**.
> - `provider_type`: `'psychologist'` | `'counselor'`.
> - `experience_range`: `'0-4'` | `'5+'` | `null` (harus `null` untuk `counselor`).
> - `license_type`: `'SIPPK'` | `'SILP'` | `'SIPP'` | `null`.
> - `sipp_number`: **wajib** untuk `psychologist`, `null`/kosongkan untuk `counselor`.
> - `approach_slugs`: maksimal **3** item. `specialty_slugs`: minimal **1** item.

### Endpoint `PATCH` / `POST` Operasional Lainnya
```json
// PATCH /api/v1/admin/psychologists/:id/verification
{
  "verification_status": "verified",
  "is_active": true,
  "sipp_number": "SIPP-2026-0002",
  "sipp_expires_at": "2028-12-31",
  "full_name_with_title": "Dimas Pratama, M.Psi., Psikolog"
}

// PATCH /api/v1/admin/psychologists/:id/payout-account/verify
{ "verified": true }

// PATCH /api/v1/admin/clients/:id/suspend
{ "is_suspended": true, "reason": "Pelanggaran ketentuan layanan." }

// PATCH /api/v1/admin/payouts/:id
{
  "status": "paid_out",
  "transfer_ref": "TRF-BCA-20270102-001",
  "admin_note": "Transfer selesai diproses tim finance."
}

// PATCH /api/v1/admin/support-tickets/:id
{
  "status": "resolved",
  "admin_note": "Data SIPP terbaru sudah diperbarui."
}

// POST /api/v1/admin/specialties  (PATCH pakai subset field yang sama)
{
  "slug": "manajemen-stres",
  "tag": "TOPIK 07",
  "display_name": "Manajemen Stres Kuliah",
  "short_label": "Stres Kuliah",
  "description": "Strategi menghadapi tekanan akademik dan ujian."
}

// POST /api/v1/admin/packages
{
  "pricing_tier": "psychologist",
  "provider_type": "psychologist",
  "experience_range": "0-4",
  "counseling_method": "chat",
  "session_count": 1,
  "original_price_idr": 179000,
  "discount_percentage": 0,
  "is_active": true
}

// PATCH /api/v1/admin/packages/:id
{
  "original_price_idr": 179000,
  "discount_percentage": 10,
  "is_active": true
}
```
> **Catatan enum:**
> - `payouts.status` (`PATCH`): `'processing'` | `'paid_out'` | `'rejected'`
> - `support_tickets.status` (`PATCH`): `'pending'` | `'in_progress'` | `'resolved'`
> - `packages.discount_percentage`: hanya boleh `0`, `10`, atau `15`
> - `packages.session_count`: hanya boleh `1`, `2`, atau `4`

---

## 5. Catatan Tambahan & Cleanup

- **Hapus file data dummy yang sudah tidak terpakai** di `frontend/src/features/admin/data/` (`usersData.js`, `psychologistsData.js`, `schedulesData.js`, `transactionsData.js`) setelah seluruh halaman memakai API asli.
- **Catatan opsional untuk Backend *(tidak memblokir frontend, 0 ubah DB)*:**
  1. Pada `GET /admin/transactions`: sertakan join nama klien & nama praktisi agar tabel transaksi menampilkan nama lengkap (tidak hanya nomor order).
  2. Pada `GET /admin/sessions`: sertakan `final_price_idr` dari `counseling_packages` bila ingin menampilkan nominal harga sesi di tabel Jadwal Admin.

---

## 6. Checklist Verifikasi (Definition of Done)

- [ ] Admin bisa menambah akun **Psikolog (`0–4` / `5+` thn)** dan **Konselor Sebaya** langsung dari `/admin/psychologists`, dan akun baru bisa langsung login.
- [ ] Toggle aktif/nonaktif praktisi, edit/verifikasi SIPP, dan verifikasi rekening bank **tetap tersimpan setelah refresh halaman**.
- [ ] Admin bisa melihat detail klien & suspend/aktifkan akun di `/admin/users`.
- [ ] Admin bisa memproses pencairan dana di `/admin/payouts`, membalas tiket di `/admin/tickets`, CRUD spesialisasi & paket di `/admin/catalog`, serta membaca log di `/admin/audit-logs`.
- [ ] Halaman **Laporan** menampilkan data asli dari database (bukan dummy) dan **Pengaturan Admin** benar-benar mengubah profil & kata sandi di Supabase Auth.
- [ ] Tidak ada tombol aksi palsu (state lokal tanpa API), tampilan responsif di desktop & mobile, serta `npm --prefix frontend run build` lulus tanpa error.
