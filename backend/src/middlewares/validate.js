import { AppError } from './errorHandler.js';

/**
 * Validasi request (body, query, params) memakai skema Zod.
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    const collectedErrors = [];

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          collectedErrors.push({
            location: part,
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      } else {
        req[part] = result.data;
      }
    }

    if (collectedErrors.length > 0) {
      return next(
        new AppError(400, 'Data permintaan tidak valid. Periksa kembali isian Anda.', collectedErrors)
      );
    }

    return next();
  };
}
