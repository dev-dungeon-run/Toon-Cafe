const readline = require("node:readline");
const { randomUUID } = require("node:crypto");
const { stdin, stdout } = require("node:process");
const argon2 = require("argon2");
const pool = require("../config/database");
const { emailSchema, passwordSchema } = require("../validation/common");

function ask(prompt) {
  const interfaceInstance = readline.createInterface({ input: stdin, output: stdout });
  return new Promise((resolve) => interfaceInstance.question(prompt, (answer) => {
    interfaceInstance.close();
    resolve(answer);
  }));
}

function askHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new Error("Admin setup requires an interactive terminal so the password can be entered without echo.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdout.write("\n");
    };

    const onData = (chunk) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Admin setup cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else if (character >= " ") {
          value += character;
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function createAdmin() {
  const email = emailSchema.parse(await ask("Administrator email: "));
  const password = passwordSchema.parse(await askHidden("Administrator password (hidden): "));
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
  });

  try {
    const result = await pool.query(`
      INSERT INTO users (id, display_name, email, password_hash, role_id)
      SELECT $1, $2, $3, $4, roles.id
      FROM roles
      WHERE roles.name = 'admin'
      RETURNING id, email
    `, [randomUUID(), "Toon Café Admin", email, passwordHash]);
    console.log(`Administrator created: ${result.rows[0].email}`);
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("An account already uses that email.");
    }
    throw error;
  }
}

createAdmin()
  .catch((error) => {
    console.error("Could not create administrator.", error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
