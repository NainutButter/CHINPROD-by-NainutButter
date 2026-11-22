const mysql = require('mysql2/promise');

function createPool(databaseConfig) {
  return mysql.createPool({
    ...databaseConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    timezone: 'Z'
  });
}

module.exports = { createPool };
