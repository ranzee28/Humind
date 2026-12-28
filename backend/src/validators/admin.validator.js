import { z } from 'zod';
import { isoDateSchema, paginationQuerySchema, uuidParamSchema } from './common.js';
import { COUNSELING_METHODS } from '../config/constants.js';

export const listClientsSchema = {
  query: paginationQuerySchema.extend({
    search: z.string().trim().max(100).optional(),
    suspended: z.enum(['true', 'false']).optional(),
  }),
};

export const suspendClientSchema = {
  params: uuidParamSchema,
  body: z.object({
    is_suspended: z.boolean(),
    reason: z.string().trim().max(500).optional().default(''),
  }),
};

export const createPsychologistAccountSchema = {
  body: z
    .object({
      email: z.string().trim().toLowerCase().email('Format email tidak valid.'),
      temporary_password: z.string().min(8, 'Password sementara minimal 8 karakter.').max(128),
      full_name_with_title: z.string().trim().min(3).max(150),
      slug: z
        .string()
        .trim()
        .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.')
        .max(120)
        .optional(),
      provider_type: z.enum(['psychologist', 'counselor']).default('psychologist'),
      experience_range: z.enum(['0-4', '5+']).nullable().optional(),
      license_type: z.enum(['SIPPK', 'SILP', 'SIPP']).nullable().optional(),
      sipp_number: z.string().trim().min(5).max(80).nullable().optional(),
      str_number: z.string().trim().max(80).nullable().optional(),
      sipp_expires_at: isoDateSchema.optional(),
      sipp_document_url: z.string().trim().url().optional(),
      verification_status: z.enum(['pending', 'verified']).default('verified'),
      clinical_role: z.string().trim().min(2).max(100).optional(),
      approach: z.string().trim().max(200).optional(),
      approach_slugs: z.array(z.string().trim().min(1).max(60)).max(3, 'Maksimal 3 pendekatan baku.').default([]),
      approach_custom: z.string().trim().max(120).optional(),
      languages: z.string().trim().max(50).default('ID'),
      supported_methods: z.array(z.enum(COUNSELING_METHODS)).min(1).default(['chat', 'video']),
      bio_summary: z.string().trim().max(2000).optional(),
      avatar_url: z.string().trim().url().optional(),
      years_of_experience: z.number().int().min(0).max(60).default(0),
      specialty_slugs: z.array(z.string().trim().min(2).max(80)).min(1),
    })
    .superRefine((data, ctx) => {
      if (data.provider_type === 'psychologist' && !data.sipp_number) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['sipp_number'],
          message: 'Nomor izin (sipp_number) wajib diisi untuk Psikolog.',
        });
      }
    }),
};

export const verifyPsychologistSchema = {
  params: uuidParamSchema,
  body: z.object({
    verification_status: z.enum(['pending', 'verified', 'expired', 'suspended']),
    sipp_number: z.string().trim().min(5).max(80).optional(),
    sipp_expires_at: isoDateSchema.optional(),
    full_name_with_title: z.string().trim().min(3).max(150).optional(),
    is_active: z.boolean().optional(),
  }),
};

export const createSpecialtySchema = {
  body: z.object({
    slug: z.string().trim().regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.').max(80),
    tag: z.string().trim().max(40).optional(),
    display_name: z.string().trim().min(2).max(120),
    short_label: z.string().trim().min(2).max(60),
    description: z.string().trim().max(500).optional(),
  }),
};

export const updateSpecialtySchema = {
  params: uuidParamSchema,
  body: createSpecialtySchema.body.partial(),
};

export const createPackageSchema = {
  body: z.object({
    pricing_tier: z.enum(['counselor', 'psychologist', 'psychologist_experienced']).default('psychologist'),
    provider_type: z.enum(['counselor', 'psychologist']).default('psychologist'),
    experience_range: z.enum(['0-4', '5+']).nullable().optional(),
    counseling_method: z.enum(COUNSELING_METHODS),
    session_count: z.union([z.literal(1), z.literal(2), z.literal(4)]),
    original_price_idr: z.number().nonnegative(),
    discount_percentage: z.union([z.literal(0), z.literal(10), z.literal(15)]),
    is_active: z.boolean().default(true),
  }),
};

export const updatePackageSchema = {
  params: uuidParamSchema,
  body: z.object({
    original_price_idr: z.number().nonnegative().optional(),
    discount_percentage: z.union([z.literal(0), z.literal(10), z.literal(15)]).optional(),
    is_active: z.boolean().optional(),
  }),
};

export const updateTicketAdminSchema = {
  params: uuidParamSchema,
  body: z.object({
    status: z.enum(['pending', 'in_progress', 'resolved']),
    admin_note: z.string().trim().max(2000).optional().default(''),
  }),
};

export const verifyPayoutAccountSchema = {
  params: uuidParamSchema,
  body: z.object({
    verified: z.boolean(),
  }),
};

export const updatePayoutAdminSchema = {
  params: uuidParamSchema,
  body: z.object({
    status: z.enum(['processing', 'paid_out', 'rejected']),
    transfer_ref: z.string().trim().max(120).optional().default(''),
    admin_note: z.string().trim().max(1000).optional().default(''),
  }),
};

export const listAuditLogsSchema = {
  query: paginationQuerySchema.extend({
    action: z.string().trim().max(100).optional(),
  }),
};
