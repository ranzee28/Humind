import * as authService from '../services/auth.service.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  const message = result.requires_email_verification
    ? 'Pendaftaran berhasil. Silakan cek email Anda untuk verifikasi sebelum masuk.'
    : 'Pendaftaran berhasil. Akun Anda siap digunakan.';
  return sendCreated(res, { message, data: result });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, { message: 'Berhasil masuk ke akun Humind.', data: result });
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshUserSession(req.body);
  return sendSuccess(res, { message: 'Token sesi berhasil diperbarui.', data: result });
});

export const logout = asyncHandler(async (req, res) => {
  const result = await authService.logoutUser(req.accessToken);
  return sendSuccess(res, { message: 'Berhasil keluar dari sesi.', data: result });
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeUserPassword(req.user, req.body);
  return sendSuccess(res, { message: 'Kata sandi berhasil diperbarui.', data: result });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body);
  return sendSuccess(res, {
    message: 'Jika email terdaftar, tautan reset kata sandi telah dikirim ke kotak masuk Anda.',
    data: result,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.confirmPasswordReset(req.body);
  return sendSuccess(res, {
    message: 'Kata sandi berhasil direset. Silakan masuk dengan kata sandi baru Anda.',
    data: result,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const profile = await authService.getOwnProfile(req.user);
  return sendSuccess(res, { message: 'Profil pengguna dimuat.', data: profile });
});

export const updateMe = asyncHandler(async (req, res) => {
  const profile = await authService.updateOwnProfile(req.user, req.body);
  return sendSuccess(res, { message: 'Profil berhasil diperbarui.', data: profile });
});

export const updateMyIdentity = asyncHandler(async (req, res) => {
  const profile = await authService.updateOwnIdentity(req.user, req.body);
  return sendSuccess(res, { message: 'Preferensi identitas dan privasi disimpan.', data: profile });
});
