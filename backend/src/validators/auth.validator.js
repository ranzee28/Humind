import { z } from 'zod';
import { aliasSchema, optionalPhoneSchema } from './common.js';

export const registerSchema = {
  body: z
    .object({
      legal_full_name: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
      email: z.string().trim().toLowerCase().email('Format email tidak valid.').max(160),
      // Selaras dengan validasi frontend saat ini (rekomendasi produksi: naikkan ke 8+ karakter)
      password: z.string().min(6, 'Kata sandi minimal 6 karakter.').max(128),
      is_anonymous: z.boolean().default(true),
      alias_name: z.string().trim().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.is_anonymous && data.alias_name) {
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

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Format email tidak valid.'),
    password: z.string().min(1, 'Kata sandi wajib diisi.').max(128),
  }),
};

export const refreshSchema = {
  body: z.object({
    refresh_token: z.string().min(10, 'Refresh token wajib diisi.'),
  }),
};

export const changePasswordSchema = {
  body: z
    .object({
      current_password: z.string().min(1, 'Kata sandi saat ini wajib diisi.'),
      new_password: z.string().min(6, 'Kata sandi baru minimal 6 karakter.').max(128),
    })
    .refine((d) => d.new_password !== d.current_password, {
      message: 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.',
      path: ['new_password'],
    }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Format email tidak valid.').max(160),
    redirect_to: z.string().trim().url('URL redirect tidak valid.').optional(),
  }),
};

export const resetPasswordSchema = {
  body: z
    .object({
      new_password: z.string().min(6, 'Kata sandi baru minimal 6 karakter.').max(128),
      access_token: z.string().trim().min(10).optional(),
      code: z.string().trim().min(4).optional(),
    })
    .refine((d) => Boolean(d.access_token || d.code), {
      message: 'Token atau kode pemulihan kata sandi wajib dikirim.',
      path: ['access_token'],
    }),
};

export const updateIdentitySchema = {
  body: z
    .object({
      is_anonymous: z.boolean(),
      alias_name: z.string().trim().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.is_anonymous) {
        const res = aliasSchema.safeParse(data.alias_name || '');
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

export const updateProfileSchema = {
  body: z
    .object({
      legal_full_name: z.string().trim().min(2, 'Nama lengkap legal minimal 2 karakter.').max(120).optional(),
      phone_number: optionalPhoneSchema.optional(),
      is_anonymous: z.boolean().optional(),
      alias_name: z.string().trim().optional(),
      emergency_contact: z
        .object({
          name: z.string().trim().max(120).default(''),
          relation: z.string().trim().max(80).default(''),
          phone: optionalPhoneSchema,
        })
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (data.is_anonymous && data.alias_name !== undefined) {
        const res = aliasSchema.safeParse(data.alias_name);
        if (!res.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['alias_name'],
            message: res.error.issues[0].message,
          });
        }
      }
      if (data.emergency_contact) {
        const { name, phone } = data.emergency_contact;
        if (name || phone) {
          if (name.length < 2) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['emergency_contact', 'name'],
              message: 'Nama kontak darurat minimal 2 karakter.',
            });
          }
          if (!phone) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['emergency_contact', 'phone'],
              message: 'Nomor telepon kontak darurat wajib diisi.',
            });
          }
        }
      }
    }),
};
