const { Pool } = require('pg');

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: true },
    }
  : {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    };

const pool = new Pool({
  ...poolConfig,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Prevent unhandled 'error' events on idle pool clients from crashing Node.js.
pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

// Ensure every checked-out Client also has an error listener if terminated mid-use.
pool.on('connect', (client) => {
  client.on('error', (err) => {
    console.error('PostgreSQL client error:', err.message);
  });
});

// Non-leaking startup connectivity probe (pool.query acquires & releases cleanly).
pool.query('SELECT 1')
  .then(() => {
    console.log('PostgreSQL connected successfully');
  })
  .catch((err) => {
    console.error('Database connection failed:', err.message);
  });

module.exports = pool;
