import { z } from 'zod';
import { hhmmTimeSchema, uuidParamSchema } from './common.js';
import { COUNSELING_METHODS, SUPPORT_TICKET_TOPICS } from '../config/constants.js';

export const updatePsychologistProfileSchema = {
  body: z.object({
    approach: z.string().trim().max(200).optional(),
    approach_slugs: z.array(z.string().trim().min(1).max(60)).max(3, 'Maksimal 3 pendekatan baku.').optional(),
    approach_custom: z.string().trim().max(120).optional(),
    experience_range: z.enum(['0-4', '5+']).nullable().optional(),
    specialization_slug: z.string().trim().max(80).optional(),
    education: z.string().trim().max(200).optional(),
    scope_summary: z.string().trim().max(1000).optional(),
    languages: z.string().trim().min(2).max(50).optional(),
    years_of_experience: z.number().int().min(0).max(60).optional(),
    bio_summary: z.string().trim().min(20, 'Ringkasan biografi faktual minimal 20 karakter.').max(2000).optional(),
    bio_full: z.string().trim().max(4000).optional(),
    avatar_url: z.string().trim().url('URL avatar tidak valid.').optional(),
    supported_methods: z.array(z.enum(COUNSELING_METHODS)).min(1, 'Minimal 1 metode konseling harus aktif.').optional(),
    specialty_slugs: z.array(z.string().trim().min(2).max(80)).min(1, 'Minimal 1 spesialisasi harus dipilih.').optional(),
    is_active: z.boolean().optional(),
  }),
};

export const createScheduleSlotSchema = {
  body: z.object({
    day_of_week: z.number().int().min(1).max(7),
    start_time: hhmmTimeSchema,
    is_active: z.boolean().default(true),
  }),
};

export const replaceSchedulesSchema = {
  body: z.object({
    slots: z
      .array(
        z.object({
          day_of_week: z.number().int().min(1).max(7),
          start_time: hhmmTimeSchema,
          is_active: z.boolean().default(true),
        })
      )
      .max(70),
  }),
};

export const toggleScheduleSlotSchema = {
  params: uuidParamSchema,
  body: z.object({
    is_active: z.boolean(),
  }),
};

export const createSupportTicketSchema = {
  body: z.object({
    topic: z.enum(SUPPORT_TICKET_TOPICS),
    subject: z.string().trim().min(5, 'Subjek minimal 5 karakter.').max(160),
    message: z.string().trim().min(15, 'Detail permintaan minimal 15 karakter.').max(3000),
    reference_number: z.string().trim().max(100).optional().default(''),
  }),
};

export const upsertPayoutAccountSchema = {
  body: z.object({
    bank_name: z.string().trim().min(2).max(80),
    account_number: z.string().trim().regex(/^[0-9]{6,25}$/, 'Nomor rekening harus 6–25 digit angka.'),
    account_holder_name: z.string().trim().min(2).max(120),
  }),
};

export const requestPayoutSchema = {
  body: z.object({
    amount_idr: z.number().int().positive().optional(),
  }),
};
