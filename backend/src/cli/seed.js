const fs = require("node:fs/promises");
const path = require("node:path");
const pool = require("../config/database");

async function seed(options = {}) {
  const seedFile = path.resolve(__dirname, "../../../database/seeds/001_programs.sql");
  const sql = await fs.readFile(seedFile, "utf8");
  await pool.query(sql);
  if (!options.quiet) console.log("Program catalog seed completed.");
}

module.exports = { seed };

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error("Database seed failed.", error);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
