const { Pool } = require('pg');
require('dotenv').config();

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
const isLocalUrl =
    hasDatabaseUrl &&
    (process.env.DATABASE_URL.includes('localhost') ||
        process.env.DATABASE_URL.includes('127.0.0.1'));

const pool = hasDatabaseUrl
    ? new Pool({
          connectionString: process.env.DATABASE_URL,
          ssl: isLocalUrl ? false : { rejectUnauthorized: false },
      })
    : new Pool({
          host: process.env.DB_HOST,
          port: process.env.DB_PORT,
          user: process.env.DB_USER,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
      });

pool.on('connect', () => {
    console.log('Terhubung ke database PostgreSQL');
});

pool.on('error', (err) => {
    console.error('Error tak terduga pada pool PostgreSQL:', err.message);
});

module.exports = pool;
