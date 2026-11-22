require('dotenv').config();

const { loadConfig } = require('./src/config');
const { createApp } = require('./src/app');
const { createPool } = require('./src/db/pool');
const { verifySchema } = require('./src/db/verify-schema');
const { MySQLSessionStore } = require('./src/db/mysql-session-store');

async function start() {
  const config = loadConfig(process.env);
  const pool = createPool(config.database);
  const sessionStore = new MySQLSessionStore(pool);

  try {
    await verifySchema(pool, config.auth.defaultAdminAccountId);
    await sessionStore.pruneExpired();
  } catch (error) {
    await pool.end();
    throw error;
  }

  const sessionPruner = setInterval(() => {
    sessionStore.pruneExpired().catch((error) => {
      console.error('Expired session cleanup failed:', error);
    });
  }, 60 * 60 * 1000);
  sessionPruner.unref();

  const app = createApp({ pool, sessionStore, config });
  const onListening = () => {
    console.log(`CHINPROD application listening on port ${config.port}`);
  };
  const server = config.environment === 'production'
    ? app.listen(config.port, onListening)
    : app.listen(config.port, '127.0.0.1', onListening);

  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down CHINPROD.`);
    clearInterval(sessionPruner);
    server.close((serverError) => {
      if (serverError) {
        console.error('HTTP server shutdown failed:', serverError);
        process.exitCode = 1;
      }

      pool.end().then(() => {
        process.exit();
      }).catch((databaseError) => {
        console.error('MySQL pool shutdown failed:', databaseError);
        process.exitCode = 1;
        process.exit();
      });
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('CHINPROD startup failed:', error);
  process.exitCode = 1;
});
