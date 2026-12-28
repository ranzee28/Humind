import { z } from 'zod';
import { isoDateSchema, hhmmTimeSchema, aliasSchema, uuidParamSchema } from './common.js';
import { COUNSELING_METHODS, PAYMENT_METHODS } from '../config/constants.js';

export const listPsychologistsSchema = {
  query: z.object({
    provider_type: z.enum(['psychologist', 'counselor']).optional(),
    specialty: z.string().trim().max(80).optional(),
    method: z.enum(COUNSELING_METHODS).optional(),
    search: z.string().trim().max(100).optional(),
  }),
};

export const getPsychologistSlotsSchema = {
  params: z.object({ id: z.string().uuid('ID praktisi tidak valid.') }),
  query: z.object({
    date: isoDateSchema.optional(),
    days: z.coerce.number().int().min(1).max(14).default(7),
  }),
};

export const createMoodLogSchema = {
  body: z.object({
    client_local_id: z.string().trim().max(100).optional(),
    mood_score: z.number().int().min(1).max(5),
    trigger_tags: z.array(z.string().trim().min(1).max(60)).max(3).default([]),
    habit_water: z.boolean().default(false),
    habit_screen_break: z.boolean().default(false),
    habit_breathing: z.boolean().default(false),
    notes: z.string().trim().max(1000).optional().default(''),
    logged_at: z.string().datetime({ offset: true }).optional(),
  }),
};

export const syncMoodLogsSchema = {
  body: z.object({
    logs: z.array(createMoodLogSchema.body).min(1).max(30),
  }),
};

export const createOrderSchema = {
  body: z
    .object({
      package_id: z.string().uuid('ID paket tidak valid.'),
      psychologist_id: z.string().uuid('ID praktisi tidak valid.'),
      scheduled_date: isoDateSchema,
      start_time: hhmmTimeSchema,
      identity_mode: z.enum(['real_name', 'anonymous']).default('anonymous'),
      alias_name: z.string().trim().optional(),
      informed_consent_accepted: z.literal(true, {
        errorMap: () => ({
          message: 'Persetujuan Informed Consent wajib dicentang sebelum memesan sesi.',
        }),
      }),
    })
    .superRefine((data, ctx) => {
      if (data.identity_mode === 'anonymous' && data.alias_name) {
        const res = aliasSchema.safeParse(data.alias_name);
        if (!res.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['alias_name'],
            message: res.error.issues[0].message,
          });
        }
      }
    }),
};

export const scheduleNextSchema = {
  body: z.object({
    order_id: z.string().uuid('ID order tidak valid.'),
    psychologist_id: z.string().uuid('ID praktisi tidak valid.'),
    scheduled_date: isoDateSchema,
    start_time: hhmmTimeSchema,
    identity_mode: z.enum(['real_name', 'anonymous']).default('anonymous'),
    alias_name: z.string().trim().optional(),
    informed_consent_accepted: z.literal(true, {
      errorMap: () => ({
        message: 'Persetujuan Informed Consent wajib dicentang.',
      }),
    }),
  }),
};

export const chargePaymentSchema = {
  body: z.object({
    order_id: z.string().uuid('ID order tidak valid.'),
    payment_method: z.enum(PAYMENT_METHODS),
  }),
};

export const mockSimulatePaidSchema = {
  body: z.object({
    payment_gateway_ref: z.string().trim().min(5).max(120),
    status: z.enum(['paid', 'failed', 'expired']).default('paid'),
  }),
};

const mockWebhookBodySchema = z.object({
  payment_gateway_ref: z.string().trim().min(5).max(120),
  status: z.enum(['paid', 'failed', 'expired', 'refunded']),
  paid_at: z.string().datetime({ offset: true }).optional(),
  gross_amount_idr: z.number().nonnegative().optional(),
  raw_event_id: z.string().trim().max(120).optional(),
});

const midtransWebhookBodySchema = z
  .object({
    order_id: z.string().trim().min(5).max(120),
    status_code: z.string().trim().min(1).max(10),
    gross_amount: z.union([z.string().min(1), z.number().nonnegative()]).transform((v) => String(v)),
    signature_key: z.string().trim().min(32).max(256),
    transaction_status: z.string().trim().min(1).max(50),
    fraud_status: z.string().trim().max(50).optional(),
    transaction_id: z.string().trim().max(120).optional(),
    settlement_time: z.string().trim().max(60).optional(),
  })
  .passthrough();

export const paymentWebhookSchema = {
  body: z.union([midtransWebhookBodySchema, mockWebhookBodySchema]),
};

const dass21AnswersShape = {};
for (let i = 1; i <= 21; i += 1) {
  dass21AnswersShape[String(i)] = z.coerce.number().int().min(0).max(3);
}

export const submitDass21Schema = {
  params: uuidParamSchema,
  body: z.object({
    answers: z.object(dass21AnswersShape),
  }),
};

export const upsertReviewSchema = {
  params: uuidParamSchema,
  body: z.object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(3, 'Komentar minimal 3 karakter.').max(1000),
  }),
};

export const practitionerSlugParamSchema = {
  params: z.object({
    slug: z.string().trim().min(2).max(160),
  }),
};
