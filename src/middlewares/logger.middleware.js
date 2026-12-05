const { randomUUID } = require('crypto');

module.exports = function logger(req, res, next) {
  const requestId = randomUUID();
  const start = Date.now();

  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${requestId} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`
    );
  });

  next();
};
