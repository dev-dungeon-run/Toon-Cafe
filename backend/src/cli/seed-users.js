// Creates the three starter accounts: one administrator and two regular members.
//
//   npm run db:seed-users
//
// Emails and passwords come from the environment (see .env.example). When a
// password is left blank:
//   - in development, the test password listed in the README is used, so the
//     README credentials work locally;
//   - in production (NODE_ENV=production), a random password is generated and
//     printed once, because the README passwords are public.
// Accounts that already exist are left untouched.
const { randomBytes, randomUUID } = require("node:crypto");
const argon2 = require("argon2");
const pool = require("../config/database");
const { emailSchema, passwordSchema } = require("../validation/common");

const ACCOUNTS = [
  {
    // The README's "Admin" test account is the owner (super admin), so it can see everything.
    role: "owner",
    label: "Admin (owner)",
    emailVar: "SEED_ADMIN_EMAIL",
    passwordVar: "SEED_ADMIN_PASSWORD",
    defaultEmail: "admin@tooncafe.test",
    testPassword: "ToonCafeAdmin2026!",
    displayName: "Toon Café Admin",
    username: "tooncafe_admin",
    bio: "Keeper of the remote. Schedules the cartoons and keeps the guide tidy.",
    avatarKey: "star"
  },
  {
    role: "user",
    label: "Member 1",
    emailVar: "SEED_MEMBER_EMAIL",
    passwordVar: "SEED_MEMBER_PASSWORD",
    defaultEmail: "member@tooncafe.test",
    testPassword: "ToonCafeMember1!",
    displayName: "Toon Fan",
    username: "toonfan",
    bio: "Saturday-morning cartoons and a big cup of cocoa.",
    avatarKey: "cat"
  },
  {
    role: "user",
    label: "Member 2",
    emailVar: "SEED_MEMBER2_EMAIL",
    passwordVar: "SEED_MEMBER2_PASSWORD",
    defaultEmail: "member2@tooncafe.test",
    testPassword: "ToonCafeMember2!",
    displayName: "Popcorn Pal",
    username: "popcornpal",
    bio: "Movie nights, extra butter, and every animated film ever made.",
    avatarKey: "ghost"
  }
];

const isProduction = process.env.NODE_ENV === "production";

function readPassword(account) {
  const supplied = process.env[account.passwordVar];
  if (supplied) return { password: passwordSchema.parse(supplied), generated: false };
  if (!isProduction) return { password: account.testPassword, generated: false, testPassword: true };
  return { password: randomBytes(18).toString("base64url"), generated: true };
}

async function seedAccount(account, log) {
  const email = emailSchema.parse(process.env[account.emailVar] || account.defaultEmail);
  const existing = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER($1)", [email]);
  if (existing.rowCount) {
    log(`${account.label}: ${email} already exists — left unchanged.`);
    return null;
  }

  const { password, generated, testPassword } = readPassword(account);
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
  });

  // Fall back to a suffixed username if someone already took the friendly one.
  const taken = await pool.query("SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)", [account.username]);
  const username = taken.rowCount ? `${account.username}_${randomBytes(3).toString("hex")}` : account.username;

  await pool.query(`
    INSERT INTO users (id, display_name, email, password_hash, role_id, username, bio, avatar_key)
    SELECT $1, $2, $3, $4, roles.id, $5, $6, $7
    FROM roles
    WHERE roles.name = $8
  `, [randomUUID(), account.displayName, email, passwordHash, username, account.bio, account.avatarKey, account.role]);

  log(`${account.label}: created ${email} (@${username})${testPassword ? " with the README test password" : ""}`);
  return generated ? { label: account.label, email, password } : null;
}

async function seedUsers(options = {}) {
  const log = options.quiet ? () => {} : console.log;
  const generated = [];
  for (const account of ACCOUNTS) {
    const result = await seedAccount(account, log);
    if (result) generated.push(result);
  }

  if (generated.length) {
    console.log("\nGenerated passwords (shown only once — store them somewhere safe):");
    for (const { label, email, password } of generated) {
      console.log(`  ${label}  ${email}  ${password}`);
    }
  }
}

module.exports = { seedUsers };

if (require.main === module) {
  seedUsers()
    .catch((error) => {
      console.error("Could not create the starter accounts.", error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
