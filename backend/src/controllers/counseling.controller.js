import * as counselingService from '../services/counseling.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMessages = asyncHandler(async (req, res) => {
  const data = await counselingService.listMessages(req.user, req.params.id);
  return sendSuccess(res, { message: 'Riwayat pesan sesi dimuat.', data });
});

export const postMessage = asyncHandler(async (req, res) => {
  const data = await counselingService.sendMessage(req.user, req.params.id, req.body);
  return sendCreated(res, { message: 'Pesan terkirim.', data });
});

export const postCrisisAlert = asyncHandler(async (req, res) => {
  const data = await counselingService.triggerCrisisAlert(req.user, req.params.id);
  return sendCreated(res, { message: 'Kartu rujukan krisis darurat berhasil dikirim.', data });
});

export const getSummary = asyncHandler(async (req, res) => {
  const data = await counselingService.getSessionSummary(req.user, req.params.id);
  return sendSuccess(res, { message: 'Rangkuman sesi dimuat.', data });
});

export const saveSummary = asyncHandler(async (req, res) => {
  const data = await counselingService.saveSessionSummary(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Rangkuman pasca-sesi berhasil disimpan.', data });
});

export const getPrivateNote = asyncHandler(async (req, res) => {
  const data = await counselingService.getPrivateClinicalNote(req.user, req.params.id);
  return sendSuccess(res, { message: 'Catatan klinis privat dimuat.', data });
});

export const savePrivateNote = asyncHandler(async (req, res) => {
  const data = await counselingService.savePrivateClinicalNote(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Catatan klinis privat berhasil disimpan terenkripsi.', data });
});

export const patchStatus = asyncHandler(async (req, res) => {
  const data = await counselingService.updateSessionStatus(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Status sesi berhasil diperbarui.', data });
});

export const patchNoShow = asyncHandler(async (req, res) => {
  const data = await counselingService.markSessionNoShow(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Sesi ditandai no-show.', data });
});

export const getCallToken = asyncHandler(async (req, res) => {
  const data = await counselingService.generateCallToken(req.user, req.params.id);
  return sendSuccess(res, { message: 'Token LiveKit berhasil dibuat.', data });
});
