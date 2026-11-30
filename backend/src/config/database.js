const { Pool } = require("pg");
const env = require("./env");

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: env.NODE_ENV === "production" ? { rejectUnauthorized: true } : false
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error.", error);
});

module.exports = pool;
