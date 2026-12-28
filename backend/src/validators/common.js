import { z } from 'zod';
import { validateAliasText } from '../utils/aliasBlacklist.js';

export const uuidParamSchema = z.object({
  id: z.string().uuid('ID harus berupa UUID yang valid.'),
});

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD.');

export const hhmmTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam harus HH:MM (24 jam).');

export const optionalPhoneSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    const digits = val.replace(/\D/g, '');
    return digits.length >= 9 && digits.length <= 15 && /^[0-9+\-\s()]+$/.test(val);
  }, 'Nomor telepon harus 9–15 digit angka dan hanya boleh berisi angka, spasi, +, atau tanda hubung.')
  .optional()
  .default('');

export const aliasSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    const err = validateAliasText(val);
    if (err) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: err });
    }
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
