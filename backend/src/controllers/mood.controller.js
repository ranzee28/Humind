import * as moodService from '../services/mood.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listMoods = asyncHandler(async (req, res) => {
  const data = await moodService.listMoodLogs(req.user.id);
  return sendSuccess(res, { message: 'Riwayat mood dimuat.', data });
});

export const createMood = asyncHandler(async (req, res) => {
  const data = await moodService.createMoodLog(req.user.id, req.body);
  return sendCreated(res, { message: 'Catatan mood berhasil disimpan.', data });
});

export const syncMoods = asyncHandler(async (req, res) => {
  const data = await moodService.syncMoodLogs(req.user.id, req.body.logs);
  return sendSuccess(res, { message: 'Riwayat mood berhasil disinkronkan.', data });
});

export const removeMood = asyncHandler(async (req, res) => {
  const data = await moodService.deleteMoodLog(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'Catatan mood berhasil dihapus.', data });
});
