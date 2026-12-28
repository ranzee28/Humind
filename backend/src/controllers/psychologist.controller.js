import * as psyService from '../services/psychologist.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  const data = await psyService.getOwnPsychologistProfile(req.user);
  return sendSuccess(res, { message: 'Profil praktisi dimuat.', data });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = await psyService.updateOwnPsychologistProfile(req.user, req.body);
  return sendSuccess(res, { message: 'Profil praktisi berhasil diperbarui.', data });
});

export const listSchedules = asyncHandler(async (req, res) => {
  const data = await psyService.listOwnSchedules(req.user);
  return sendSuccess(res, { message: 'Jadwal praktik mingguan dimuat.', data });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const data = await psyService.createScheduleSlot(req.user, req.body);
  return sendCreated(res, { message: 'Slot jadwal praktik berhasil ditambahkan.', data });
});

export const replaceSchedules = asyncHandler(async (req, res) => {
  const data = await psyService.replaceSchedules(req.user, req.body);
  return sendSuccess(res, { message: 'Seluruh slot jadwal mingguan berhasil diperbarui.', data });
});

export const toggleSchedule = asyncHandler(async (req, res) => {
  const data = await psyService.toggleScheduleSlot(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Status slot berhasil diperbarui.', data });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const data = await psyService.deleteScheduleSlot(req.user, req.params.id);
  return sendSuccess(res, { message: 'Slot jadwal berhasil dihapus.', data });
});

export const listSessions = asyncHandler(async (req, res) => {
  const data = await psyService.listOwnSessions(req.user);
  return sendSuccess(res, { message: 'Daftar sesi praktisi dimuat.', data });
});

export const listTickets = asyncHandler(async (req, res) => {
  const data = await psyService.listOwnSupportTickets(req.user);
  return sendSuccess(res, { message: 'Daftar tiket koordinasi dimuat.', data });
});

export const createTicket = asyncHandler(async (req, res) => {
  const data = await psyService.createSupportTicket(req.user, req.body);
  return sendCreated(res, { message: 'Tiket berhasil dikirim ke tim admin Humind.', data });
});

export const getPayoutAccount = asyncHandler(async (req, res) => {
  const data = await psyService.getOwnPayoutAccount(req.user);
  return sendSuccess(res, { message: 'Data rekening pencairan dimuat.', data });
});

export const upsertPayoutAccount = asyncHandler(async (req, res) => {
  const data = await psyService.upsertOwnPayoutAccount(req.user, req.body);
  return sendSuccess(res, {
    message: 'Rekening pencairan disimpan dan menunggu verifikasi tim admin.',
    data,
  });
});

export const getEarnings = asyncHandler(async (req, res) => {
  const data = await psyService.getOwnEarnings(req.user);
  return sendSuccess(res, { message: 'Rincian pendapatan praktisi dimuat.', data });
});

export const listPayouts = asyncHandler(async (req, res) => {
  const data = await psyService.listOwnPayouts(req.user);
  return sendSuccess(res, { message: 'Riwayat pencairan dana dimuat.', data });
});

export const createPayout = asyncHandler(async (req, res) => {
  const data = await psyService.requestOwnPayout(req.user, req.body);
  return sendCreated(res, {
    message: 'Pengajuan pencairan dana berhasil dikirim ke tim finance.',
    data,
  });
});
