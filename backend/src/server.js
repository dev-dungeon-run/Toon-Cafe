const app = require("./app");
const env = require("./config/env");
const pool = require("./config/database");
const { store } = require("./security/session");

async function start() {
  await pool.query("SELECT 1");
  const server = app.listen(env.PORT, () => {
    console.log(`Toon Café server listening on port ${env.PORT}.`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; closing server.`);
    server.close(async (error) => {
      if (error) {
        console.error("HTTP server shutdown failed.", error);
        process.exitCode = 1;
      }
      await store.close();
      await pool.end();
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch(async (error) => {
  console.error("Server startup failed. Check database connectivity and configuration.", error);
  await store.close();
  await pool.end();
  process.exitCode = 1;
});
