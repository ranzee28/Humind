/**
 * Membungkus controller async agar error otomatis diteruskan ke errorHandler terpusat.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
