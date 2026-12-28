export class AppError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
    errors: [],
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // Error parsing JSON body yang tidak valid
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Format JSON pada request body tidak valid.',
      errors: [],
    });
  }

  // Body melebihi batas ukuran
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Ukuran data yang dikirim melebihi batas maksimal.',
      errors: [],
    });
  }

  // CORS origin ditolak
  if (err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
    return res.status(403).json({
      success: false,
      message: 'Origin permintaan tidak diizinkan oleh kebijakan keamanan CORS.',
      errors: [],
    });
  }

  const statusCode = err.isOperational ? err.statusCode : 500;
  const logPayload = {
    statusCode,
    path: req.originalUrl,
    method: req.method,
    requestId: req.id,
    code: err.code,
  };

  if (statusCode >= 500) {
    req.log?.error({ ...logPayload, err: err.message }, 'Unhandled server error');
  } else {
    req.log?.warn(logPayload, err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.'
        : err.message,
    errors: err.isOperational ? err.errors : [],
  });
}
