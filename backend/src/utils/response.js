export function sendSuccess(res, { message = 'Operasi berhasil', data = null, meta = undefined, statusCode = 200 } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendCreated(res, { message = 'Data berhasil dibuat', data = null } = {}) {
  return sendSuccess(res, { message, data, statusCode: 201 });
}
