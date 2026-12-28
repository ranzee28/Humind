import * as engagementService from '../services/engagement.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const submitDass21 = asyncHandler(async (req, res) => {
  const data = await engagementService.submitDass21(req.user, req.params.id, req.body);
  return sendCreated(res, {
    message: 'Jawaban DASS-21 berhasil disimpan dan diteruskan ke Psikolog Anda.',
    data,
  });
});

export const getDass21Status = asyncHandler(async (req, res) => {
  const data = await engagementService.getDass21Status(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Status pengisian DASS-21 dimuat.',
    data,
  });
});

export const getDass21Result = asyncHandler(async (req, res) => {
  const data = await engagementService.getDass21ResultForPsychologist(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Hasil DASS-21 privat dimuat.',
    data,
  });
});

export const createReview = asyncHandler(async (req, res) => {
  const data = await engagementService.upsertSessionReview(req.user, req.params.id, req.body);
  return sendCreated(res, {
    message: 'Ulasan sesi berhasil disimpan.',
    data,
  });
});

export const updateReview = asyncHandler(async (req, res) => {
  const data = await engagementService.upsertSessionReview(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Ulasan sesi berhasil diperbarui.',
    data,
  });
});
