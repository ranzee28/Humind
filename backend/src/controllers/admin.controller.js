import * as adminService from '../services/admin.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminOverview();
  return sendSuccess(res, { message: 'Ringkasan dashboard admin dimuat.', data });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const data = await adminService.listAuditLogs(req.query);
  return sendSuccess(res, { message: 'Audit log admin dimuat.', data: data.items, meta: data.pagination });
});

// Client management
export const listClients = asyncHandler(async (req, res) => {
  const data = await adminService.listClients(req.query);
  return sendSuccess(res, { message: 'Daftar akun klien dimuat.', data: data.items, meta: data.pagination });
});

export const getClientDetail = asyncHandler(async (req, res) => {
  const data = await adminService.getClientById(req.params.id);
  return sendSuccess(res, { message: 'Detail akun klien dimuat.', data });
});

export const suspendClient = asyncHandler(async (req, res) => {
  const data = await adminService.setClientSuspended(req.user, req.params.id, req.body, req.ip);
  const msg = data.is_suspended
    ? 'Akun klien berhasil di-suspend.'
    : 'Akun klien berhasil diaktifkan kembali.';
  return sendSuccess(res, { message: msg, data });
});

// Psychologist management
export const listPsychologists = asyncHandler(async (_req, res) => {
  const data = await adminService.listAllPsychologists();
  return sendSuccess(res, { message: 'Daftar seluruh psikolog dimuat.', data });
});

export const createPsychologist = asyncHandler(async (req, res) => {
  const data = await adminService.createPsychologistAccount(req.user, req.body, req.ip);
  return sendCreated(res, { message: 'Akun psikolog mitra berhasil dibuat.', data });
});

export const verifyPsychologist = asyncHandler(async (req, res) => {
  const data = await adminService.updatePsychologistVerification(req.user, req.params.id, req.body, req.ip);
  return sendSuccess(res, { message: 'Status verifikasi SIPP psikolog berhasil diperbarui.', data });
});

// Master data
export const createSpecialty = asyncHandler(async (req, res) => {
  const data = await adminService.createSpecialty(req.user, req.body, req.ip);
  return sendCreated(res, { message: 'Spesialisasi berhasil ditambahkan.', data });
});

export const updateSpecialty = asyncHandler(async (req, res) => {
  const data = await adminService.updateSpecialty(req.user, req.params.id, req.body, req.ip);
  return sendSuccess(res, { message: 'Spesialisasi berhasil diperbarui.', data });
});

export const deleteSpecialty = asyncHandler(async (req, res) => {
  const data = await adminService.deleteSpecialty(req.user, req.params.id, req.ip);
  return sendSuccess(res, { message: 'Spesialisasi berhasil dihapus.', data });
});

export const createPackage = asyncHandler(async (req, res) => {
  const data = await adminService.createPackage(req.user, req.body, req.ip);
  return sendCreated(res, { message: 'Paket konseling berhasil ditambahkan.', data });
});

export const updatePackage = asyncHandler(async (req, res) => {
  const data = await adminService.updatePackage(req.user, req.params.id, req.body, req.ip);
  return sendSuccess(res, { message: 'Paket konseling berhasil diperbarui.', data });
});

// Support tickets & finance
export const listTickets = asyncHandler(async (req, res) => {
  const data = await adminService.listAllSupportTickets(req.query.status);
  return sendSuccess(res, { message: 'Daftar tiket koordinasi dimuat.', data });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const data = await adminService.updateSupportTicket(req.user, req.params.id, req.body, req.ip);
  return sendSuccess(res, { message: 'Tiket berhasil diperbarui.', data });
});

export const verifyPayoutAccount = asyncHandler(async (req, res) => {
  const data = await adminService.verifyPayoutAccount(req.user, req.params.id, req.body, req.ip);
  return sendSuccess(res, { message: 'Status verifikasi rekening bank diperbarui.', data });
});

export const listPayouts = asyncHandler(async (req, res) => {
  const data = await adminService.listAllPayouts(req.query.status);
  return sendSuccess(res, { message: 'Daftar pengajuan pencairan dimuat.', data });
});

export const updatePayout = asyncHandler(async (req, res) => {
  const data = await adminService.updatePayoutStatus(req.user, req.params.id, req.body, req.ip);
  return sendSuccess(res, { message: 'Status pencairan berhasil diperbarui.', data });
});

export const listTransactions = asyncHandler(async (req, res) => {
  const data = await adminService.listAllTransactions(req.query.status);
  return sendSuccess(res, { message: 'Daftar transaksi dimuat.', data });
});

export const listSessions = asyncHandler(async (req, res) => {
  const data = await adminService.listAllSessions(req.query.status);
  return sendSuccess(res, { message: 'Daftar jadwal sesi dimuat.', data });
});
