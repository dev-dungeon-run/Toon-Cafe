// Starts a throwaway PostgreSQL server for integration tests, using the
// embedded-postgres dev dependency (PostgreSQL binaries downloaded by npm).
// Nothing is installed system-wide; data lives in a temp folder that is
// deleted when the server stops.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { randomBytes } = require("node:crypto");

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startTestDatabase() {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const databaseDir = fs.mkdtempSync(path.join(os.tmpdir(), "toon-cafe-pg-"));
  const port = await freePort();
  const password = randomBytes(12).toString("hex");

  const server = new EmbeddedPostgres({
    databaseDir,
    user: "postgres",
    password,
    port,
    persistent: false,
    onLog: () => {},
    onError: () => {}
  });

  await server.initialise();
  await server.start();
  await server.createDatabase("toon_cafe_test");

  return {
    url: `postgresql://postgres:${password}@127.0.0.1:${port}/toon_cafe_test`,
    async stop() {
      await server.stop();
      fs.rmSync(databaseDir, { recursive: true, force: true });
    }
  };
}

module.exports = { startTestDatabase };
