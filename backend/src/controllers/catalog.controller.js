import * as catalogService from '../services/catalog.service.js';
import { EMERGENCY_HOTLINES } from '../config/constants.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSpecialties = asyncHandler(async (_req, res) => {
  const data = await catalogService.listSpecialties();
  return sendSuccess(res, { message: 'Daftar spesialisasi dimuat.', data });
});

export const getPackages = asyncHandler(async (_req, res) => {
  const data = await catalogService.listCounselingPackages();
  return sendSuccess(res, { message: 'Daftar paket konseling dimuat.', data });
});

export const getHotlines = asyncHandler(async (_req, res) => {
  return sendSuccess(res, { message: 'Daftar hotline darurat.', data: EMERGENCY_HOTLINES });
});

export const getPsychologists = asyncHandler(async (req, res) => {
  const data = await catalogService.listPublicPsychologists(req.query);
  return sendSuccess(res, { message: 'Direktori praktisi dimuat.', data });
});

export const getPsychologistDetail = asyncHandler(async (req, res) => {
  const data = await catalogService.getPublicPsychologistById(req.params.id);
  return sendSuccess(res, { message: 'Profil psikolog dimuat.', data });
});

export const getPractitionerDetail = asyncHandler(async (req, res) => {
  const data = await catalogService.getPublicPractitionerBySlugOrId(req.params.slug);
  return sendSuccess(res, { message: 'Profil praktisi dimuat.', data });
});

export const getPractitionerReviews = asyncHandler(async (req, res) => {
  const data = await catalogService.listPublicPractitionerReviews(req.params.id);
  return sendSuccess(res, { message: 'Daftar ulasan publik praktisi dimuat.', data });
});

export const getPsychologistSlots = asyncHandler(async (req, res) => {
  const data = await catalogService.getPsychologistSlots(req.params.id, req.query);
  return sendSuccess(res, { message: 'Ketersediaan slot dimuat.', data });
});
