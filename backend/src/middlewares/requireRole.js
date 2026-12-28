import { AppError } from './errorHandler.js';

/**
 * Middleware Role-Based Access Control (RBAC).
 * Contoh: router.get('/admin/overview', authenticate, requireRole('admin'), handler)
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Silakan masuk terlebih dahulu.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'Anda tidak memiliki hak akses untuk fitur ini.'));
    }
    return next();
  };
}
