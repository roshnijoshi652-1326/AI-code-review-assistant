const app = require('./app');
const config = require('./config/env');

const PORT = config.port;

// Global process exception handlers for maximum reliability
process.on('uncaughtException', (err) => {
  console.error('[CRITICAL] Uncaught Exception:', err.stack || err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[CRITICAL] Unhandled Promise Rejection at:', promise, 'reason:', reason);
});

// Start HTTP Server
const server = app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(` 🚀 AI Code Review Assistant Server is Live!`);
  console.log(` 🌐 Port:        ${PORT}`);
  console.log(` ⚙️  Environment: ${config.nodeEnv}`);
  console.log(` 🧠 AI Engine:   Groq (${config.groqModel})`);
  console.log(` 🩺 Health:      http://localhost:${PORT}/api/v1/health`);
  console.log(` 📝 Review API:  http://localhost:${PORT}/api/v1/review`);
  console.log(` 📊 Dashboard:   http://localhost:${PORT}/api/v1/dashboard`);
  console.log(`=======================================================`);
});

// Graceful Shutdown Handling
const shutdownGracefully = (signal) => {
  console.log(`\n[Process] Received ${signal}. Closing server gracefully...`);
  server.close(() => {
    console.log('[Process] HTTP server closed cleanly. Exiting.');
    process.exit(0);
  });

  // Force close if connections take too long to drain
  setTimeout(() => {
    console.error('[Process] Forcing shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', () => shutdownGracefully('SIGINT'));
process.on('SIGTERM', () => shutdownGracefully('SIGTERM'));