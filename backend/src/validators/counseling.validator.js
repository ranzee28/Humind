import { z } from 'zod';
import { uuidParamSchema } from './common.js';

export const sessionIdParamSchema = { params: uuidParamSchema };

export const sendMessageSchema = {
  params: uuidParamSchema,
  body: z.object({
    body: z.string().trim().min(1, 'Isi pesan tidak boleh kosong.').max(2000),
  }),
};

export const saveSummarySchema = {
  params: uuidParamSchema,
  body: z.object({
    key_takeaways: z.string().trim().min(10, 'Poin utama hasil konseling minimal 10 karakter.').max(3000),
    action_plan: z.string().trim().min(10, 'Rencana aksi pemulihan minimal 10 karakter.').max(3000),
    coping_homework: z.string().trim().max(2000).optional().default(''),
    recommended_follow_up: z.boolean().default(false),
  }),
};

export const savePrivateNoteSchema = {
  params: uuidParamSchema,
  body: z.object({
    risk_level: z.enum(['low', 'moderate', 'high']).default('low'),
    observation: z.string().trim().max(5000).optional().default(''),
    clinical_hypothesis: z.string().trim().max(5000).optional().default(''),
    next_session_focus: z.string().trim().max(3000).optional().default(''),
  }),
};

export const updateSessionStatusSchema = {
  params: uuidParamSchema,
  body: z.object({
    status: z.enum(['ongoing', 'completed']),
  }),
};

export const markNoShowSchema = {
  params: uuidParamSchema,
  body: z.object({
    note: z.string().trim().max(500).optional().default(''),
  }),
};
