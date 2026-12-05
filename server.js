const app = require('./src/app');
const config = require('./src/config/env');

const server = app.listen(config.port, () => {
  console.log(`TaskFlow API ${config.port} portunda çalışıyor (${config.nodeEnv}).`);
});

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} alındı. Sunucu kapatılıyor.`);

  server.close((error) => {
    process.exit(error ? 1 : 0);
  });

  // Boştaki keep-alive soketlerinin kapanmayı geciktirmesini önle
  server.closeIdleConnections?.();

  // Takılı bağlantılar kapanmayı engellemesin
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
