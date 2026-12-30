import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';
import * as authCtrl from '../controllers/auth.controller.js';
import * as catalogCtrl from '../controllers/catalog.controller.js';
import * as moodCtrl from '../controllers/mood.controller.js';
import * as bookingCtrl from '../controllers/booking.controller.js';
import * as counselingCtrl from '../controllers/counseling.controller.js';
import * as psyCtrl from '../controllers/psychologist.controller.js';
import * as adminCtrl from '../controllers/admin.controller.js';
import * as engagementCtrl from '../controllers/engagement.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate } from '../middlewares/validate.js';
import { authLimiter, webhookLimiter } from '../middlewares/rateLimiter.js';
import { uuidParamSchema } from '../validators/common.js';
import * as authVal from '../validators/auth.validator.js';
import * as bookingVal from '../validators/booking.validator.js';
import * as counselingVal from '../validators/counseling.validator.js';
import * as psyVal from '../validators/psychologist.validator.js';
import * as adminVal from '../validators/admin.validator.js';

const router = Router();

// --- System ---
router.get('/health', getHealth);

// --- Auth & Profile ---
router.post('/auth/register', authLimiter, validate(authVal.registerSchema), authCtrl.register);
router.post('/auth/login', authLimiter, validate(authVal.loginSchema), authCtrl.login);
router.post('/auth/refresh', authLimiter, validate(authVal.refreshSchema), authCtrl.refresh);
router.post('/auth/logout', authenticate, authCtrl.logout);
router.post('/auth/change-password', authenticate, validate(authVal.changePasswordSchema), authCtrl.changePassword);
router.post('/auth/forgot-password', authLimiter, validate(authVal.forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/auth/reset-password', authLimiter, validate(authVal.resetPasswordSchema), authCtrl.resetPassword);

router.get('/me', authenticate, authCtrl.getMe);
router.patch('/me', authenticate, validate(authVal.updateProfileSchema), authCtrl.updateMe);
router.patch('/me/identity', authenticate, validate(authVal.updateIdentitySchema), authCtrl.updateMyIdentity);

// --- Publik ---
router.get('/specialties', catalogCtrl.getSpecialties);
router.get('/counseling/packages', catalogCtrl.getPackages);
router.get('/hotlines', catalogCtrl.getHotlines);
router.get('/psychologists', validate(bookingVal.listPsychologistsSchema), catalogCtrl.getPsychologists);
router.get('/psychologists/:id', validate({ params: uuidParamSchema }), catalogCtrl.getPsychologistDetail);
router.get('/psychologists/:id/slots', validate(bookingVal.getPsychologistSlotsSchema), catalogCtrl.getPsychologistSlots);

// --- Praktisi Dual-Tier v2.0.0 (Psikolog & Konselor Sebaya) ---
router.get('/practitioners', validate(bookingVal.listPsychologistsSchema), catalogCtrl.getPsychologists);
router.get('/practitioners/:slug', validate(bookingVal.practitionerSlugParamSchema), catalogCtrl.getPractitionerDetail);
router.get('/practitioners/:id/slots', validate(bookingVal.getPsychologistSlotsSchema), catalogCtrl.getPsychologistSlots);
router.get('/practitioners/:id/reviews', validate({ params: uuidParamSchema }), catalogCtrl.getPractitionerReviews);

// --- Mood Tracker (Klien Login) ---
router.get('/mood-logs', authenticate, requireRole('client'), moodCtrl.listMoods);
router.post('/mood-logs', authenticate, requireRole('client'), validate(bookingVal.createMoodLogSchema), moodCtrl.createMood);
router.post('/mood-logs/sync', authenticate, requireRole('client'), validate(bookingVal.syncMoodLogsSchema), moodCtrl.syncMoods);
router.delete('/mood-logs/:id', authenticate, requireRole('client'), validate({ params: uuidParamSchema }), moodCtrl.removeMood);

// --- Bookings (Klien) ---
router.get('/bookings/orders', authenticate, requireRole('client'), bookingCtrl.listMyOrders);
router.post('/bookings/order', authenticate, requireRole('client'), validate(bookingVal.createOrderSchema), bookingCtrl.createOrder);
router.post('/bookings/schedule-next', authenticate, requireRole('client'), validate(bookingVal.scheduleNextSchema), bookingCtrl.scheduleNext);
router.get('/bookings/sessions', authenticate, requireRole('client'), bookingCtrl.listMySessions);
router.post('/bookings/sessions/:id/cancel', authenticate, requireRole('client'), validate({ params: uuidParamSchema }), bookingCtrl.cancelSession);

// --- Payments (Mock Adapter + HMAC Webhook) ---
router.post('/payments/charge', authenticate, requireRole('client'), validate(bookingVal.chargePaymentSchema), bookingCtrl.chargePayment);
router.get('/payments/:id', authenticate, validate({ params: uuidParamSchema }), bookingCtrl.getTransaction);
router.post('/payments/webhook', webhookLimiter, validate(bookingVal.paymentWebhookSchema), bookingCtrl.handleWebhook);
router.post('/payments/mock/simulate-paid', authenticate, validate(bookingVal.mockSimulatePaidSchema), bookingCtrl.simulateMockPayment);

// --- Ruang Telekonseling (REST) ---
router.get('/counseling/:id/messages', authenticate, validate(counselingVal.sessionIdParamSchema), counselingCtrl.getMessages);
router.post('/counseling/:id/messages', authenticate, validate(counselingVal.sendMessageSchema), counselingCtrl.postMessage);
router.post('/counseling/:id/crisis-alert', authenticate, requireRole('psychologist'), validate(counselingVal.sessionIdParamSchema), counselingCtrl.postCrisisAlert);
router.get('/counseling/:id/summary', authenticate, validate(counselingVal.sessionIdParamSchema), counselingCtrl.getSummary);
router.post('/counseling/:id/summary', authenticate, requireRole('psychologist'), validate(counselingVal.saveSummarySchema), counselingCtrl.saveSummary);
router.get('/counseling/:id/private-note', authenticate, requireRole('psychologist'), validate(counselingVal.sessionIdParamSchema), counselingCtrl.getPrivateNote);
router.put('/counseling/:id/private-note', authenticate, requireRole('psychologist'), validate(counselingVal.savePrivateNoteSchema), counselingCtrl.savePrivateNote);
router.patch('/counseling/:id/status', authenticate, requireRole('psychologist'), validate(counselingVal.updateSessionStatusSchema), counselingCtrl.patchStatus);
router.patch('/counseling/:id/no-show', authenticate, requireRole('psychologist'), validate(counselingVal.markNoShowSchema), counselingCtrl.patchNoShow);
router.post('/counseling/:id/call-token', authenticate, validate(counselingVal.sessionIdParamSchema), counselingCtrl.getCallToken);

// --- DASS-21 Pra-Sesi (Privat Psikolog) & Ulasan Klien v2.0.0 ---
router.post('/sessions/:id/dass21', authenticate, requireRole('client'), validate(bookingVal.submitDass21Schema), engagementCtrl.submitDass21);
router.get('/sessions/:id/dass21/status', authenticate, validate({ params: uuidParamSchema }), engagementCtrl.getDass21Status);
router.get('/psychologist/sessions/:id/dass21', authenticate, requireRole('psychologist'), validate({ params: uuidParamSchema }), engagementCtrl.getDass21Result);
router.post('/sessions/:id/review', authenticate, requireRole('client'), validate(bookingVal.upsertReviewSchema), engagementCtrl.createReview);
router.put('/sessions/:id/review', authenticate, requireRole('client'), validate(bookingVal.upsertReviewSchema), engagementCtrl.updateReview);

// --- Portal Praktisi Psikolog ---
const psyGuard = [authenticate, requireRole('psychologist')];
router.get('/psychologist/profile', ...psyGuard, psyCtrl.getProfile);
router.put('/psychologist/profile', ...psyGuard, validate(psyVal.updatePsychologistProfileSchema), psyCtrl.updateProfile);
router.get('/psychologist/schedules', ...psyGuard, psyCtrl.listSchedules);
router.post('/psychologist/schedules', ...psyGuard, validate(psyVal.createScheduleSlotSchema), psyCtrl.createSchedule);
router.put('/psychologist/schedules', ...psyGuard, validate(psyVal.replaceSchedulesSchema), psyCtrl.replaceSchedules);
router.patch('/psychologist/schedules/:id', ...psyGuard, validate(psyVal.toggleScheduleSlotSchema), psyCtrl.toggleSchedule);
router.delete('/psychologist/schedules/:id', ...psyGuard, validate({ params: uuidParamSchema }), psyCtrl.deleteSchedule);
router.get('/psychologist/sessions', ...psyGuard, psyCtrl.listSessions);
router.get('/psychologist/support-tickets', ...psyGuard, psyCtrl.listTickets);
router.post('/psychologist/support-tickets', ...psyGuard, validate(psyVal.createSupportTicketSchema), psyCtrl.createTicket);
router.get('/psychologist/payout-account', ...psyGuard, psyCtrl.getPayoutAccount);
router.put('/psychologist/payout-account', ...psyGuard, validate(psyVal.upsertPayoutAccountSchema), psyCtrl.upsertPayoutAccount);
router.get('/psychologist/earnings', ...psyGuard, psyCtrl.getEarnings);
router.get('/psychologist/payouts', ...psyGuard, psyCtrl.listPayouts);
router.post('/psychologist/payouts', ...psyGuard, validate(psyVal.requestPayoutSchema), psyCtrl.createPayout);

// --- Panel Admin ---
const adminGuard = [authenticate, requireRole('admin')];
router.get('/admin/overview', ...adminGuard, adminCtrl.getOverview);
router.get('/admin/audit-logs', ...adminGuard, validate(adminVal.listAuditLogsSchema), adminCtrl.getAuditLogs);

router.get('/admin/clients', ...adminGuard, validate(adminVal.listClientsSchema), adminCtrl.listClients);
router.get('/admin/clients/:id', ...adminGuard, validate({ params: uuidParamSchema }), adminCtrl.getClientDetail);
router.patch('/admin/clients/:id/suspend', ...adminGuard, validate(adminVal.suspendClientSchema), adminCtrl.suspendClient);

router.get('/admin/psychologists', ...adminGuard, adminCtrl.listPsychologists);
router.post('/admin/psychologists', ...adminGuard, validate(adminVal.createPsychologistAccountSchema), adminCtrl.createPsychologist);
router.patch('/admin/psychologists/:id/verification', ...adminGuard, validate(adminVal.verifyPsychologistSchema), adminCtrl.verifyPsychologist);

router.post('/admin/specialties', ...adminGuard, validate(adminVal.createSpecialtySchema), adminCtrl.createSpecialty);
router.patch('/admin/specialties/:id', ...adminGuard, validate(adminVal.updateSpecialtySchema), adminCtrl.updateSpecialty);
router.delete('/admin/specialties/:id', ...adminGuard, validate({ params: uuidParamSchema }), adminCtrl.deleteSpecialty);

router.post('/admin/packages', ...adminGuard, validate(adminVal.createPackageSchema), adminCtrl.createPackage);
router.patch('/admin/packages/:id', ...adminGuard, validate(adminVal.updatePackageSchema), adminCtrl.updatePackage);

router.get('/admin/support-tickets', ...adminGuard, adminCtrl.listTickets);
router.patch('/admin/support-tickets/:id', ...adminGuard, validate(adminVal.updateTicketAdminSchema), adminCtrl.updateTicket);

router.patch('/admin/psychologists/:id/payout-account/verify', ...adminGuard, validate(adminVal.verifyPayoutAccountSchema), adminCtrl.verifyPayoutAccount);
router.get('/admin/payouts', ...adminGuard, adminCtrl.listPayouts);
router.patch('/admin/payouts/:id', ...adminGuard, validate(adminVal.updatePayoutAdminSchema), adminCtrl.updatePayout);
router.get('/admin/transactions', ...adminGuard, adminCtrl.listTransactions);
router.get('/admin/sessions', ...adminGuard, adminCtrl.listSessions);

export default router;
