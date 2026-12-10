import 'dotenv/config';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  const dbStatus = await connectDatabase();

  if (dbStatus.error) {
    console.error('[Server] Startup aborted because MongoDB connection failed.');
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log(`[Server] Pushkara Mitra backend running on http://localhost:${PORT}`);
    console.log(`[Server] Health check available at http://localhost:${PORT}/api/health`);
  });

  server.on('error', async (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[Server] Port ${PORT} is already in use.`);
    } else if (err.code === 'EACCES') {
      console.error(`[Server] Insufficient privileges to bind port ${PORT}.`);
    } else {
      console.error(`[Server] HTTP server error: ${err.message}`);
    }
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });

  let isShuttingDown = false;
  const shutdown = (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error('[Server] Graceful shutdown timed out. Forcing exit.');
      process.exit(1);
    }, 5000);
    forceTimer.unref();

    server.close(async () => {
      try {
        await disconnectDatabase();
        clearTimeout(forceTimer);
        process.exit(0);
      } catch (err) {
        console.error(`[Server] Error during shutdown: ${err.message}`);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch(async (err) => {
  console.error(`[Server] Fatal startup error: ${err.message}`);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
