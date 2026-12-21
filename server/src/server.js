import http from 'node:http';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  await connectDatabase();

  const server = http.createServer(app);

  server.listen(env.port, () => {
    console.info(
      `[server] BriefReady AI API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
    console.info(`[server] Health endpoint: http://localhost:${env.port}${env.apiPrefix}/health`);
  });

  const shutdown = async (signal) => {
    console.info(`\n[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      console.info('[server] Shutdown complete.');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('[server] Forced shutdown after timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[server] Unhandled promise rejection:', reason);
  });
}

startServer().catch((err) => {
  console.error('[server] Failed to start server:', err);
  process.exit(1);
});
