const AppError = require('../utils/AppError');

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Beklenmeyen bir hata oluştu.';

  if (err instanceof AppError) {
    ({ statusCode, code, message } = err);
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Geçersiz JSON gövdesi.';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'İstek gövdesi izin verilen boyutu aşıyor.';
  }

  if (statusCode >= 500) {
    console.error(`[${req.id ?? 'no-request-id'}]`, err);
  }

  res.status(statusCode).json({ success: false, error: { code, message } });
}

module.exports = errorHandler;
