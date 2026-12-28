import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

    SUPABASE_URL: z.string().url('SUPABASE_URL harus berupa URL valid.'),
    SUPABASE_ANON_KEY: z.string().min(10, 'SUPABASE_ANON_KEY wajib diisi.'),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(10, 'SUPABASE_SERVICE_ROLE_KEY wajib diisi.'),

    CORS_ORIGINS: z
      .string()
      .default('http://localhost:5173')
      .refine(
        (val) =>
          val
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
            .every((o) => o !== '*'),
        'CORS_ORIGINS tidak boleh mengandung wildcard (*). Cantumkan origin spesifik.'
      ),

    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(120),
    AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(15),

    DATA_ENCRYPTION_KEY: z
      .string()
      .regex(
        /^[0-9a-fA-F]{64}$/,
        'DATA_ENCRYPTION_KEY wajib 64 karakter hex (32 byte). Generate dengan: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
      ),

    PAYMENT_PROVIDER: z.enum(['mock', 'midtrans']).default('mock'),
    PAYMENT_WEBHOOK_SECRET: z.string().optional().default(''),

    MIDTRANS_SERVER_KEY: z.string().optional().default(''),
    MIDTRANS_CLIENT_KEY: z.string().optional().default(''),
    MIDTRANS_IS_PRODUCTION: z
      .enum(['true', 'false'])
      .default('false')
      .transform((v) => v === 'true'),

    LIVEKIT_URL: z.string().optional().default(''),
    LIVEKIT_API_KEY: z.string().optional().default(''),
    LIVEKIT_API_SECRET: z.string().optional().default(''),

    // v2.0.0: default bagi hasil 70% Mitra / 30% Platform (PPh 21 2,5% opsional untuk Psikolog)
    REVENUE_SHARE_PERCENT: z.coerce.number().min(0).max(100).default(70),
    MIN_PAYOUT_IDR: z.coerce.number().int().min(10000).default(100000),
    COUNSELING_DURATION_MINUTES: z.coerce.number().int().positive().default(50),
    SLOT_BUFFER_MINUTES: z.coerce.number().int().min(0).default(15),
    MIN_LEAD_TIME_HOURS: z.coerce.number().int().min(0).default(2),
    SLOT_HOLD_MINUTES: z.coerce.number().int().positive().default(15),
  })
  .superRefine((data, ctx) => {
    if (data.PAYMENT_PROVIDER === 'mock' && data.PAYMENT_WEBHOOK_SECRET.length < 16) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PAYMENT_WEBHOOK_SECRET'],
        message: 'PAYMENT_WEBHOOK_SECRET minimal 16 karakter saat PAYMENT_PROVIDER=mock.',
      });
    }
    if (data.PAYMENT_PROVIDER === 'midtrans') {
      if (!data.MIDTRANS_SERVER_KEY.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MIDTRANS_SERVER_KEY'],
          message: 'MIDTRANS_SERVER_KEY wajib diisi saat PAYMENT_PROVIDER=midtrans.',
        });
      }
      if (!data.MIDTRANS_CLIENT_KEY.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MIDTRANS_CLIENT_KEY'],
          message: 'MIDTRANS_CLIENT_KEY wajib diisi saat PAYMENT_PROVIDER=midtrans.',
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(
    `[Humind Backend] Konfigurasi .env belum lengkap atau tidak valid:\n${details}\nSalin .env.example menjadi .env lalu lengkapi nilainya.`
  );
  process.exit(1);
}

const raw = parsed.data;

export const env = {
  ...raw,
  isProduction: raw.NODE_ENV === 'production',
  corsOrigins: raw.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
