const pool = require("../config/database");

async function findByEmail(email) {
  const result = await pool.query(`
    SELECT users.id, users.display_name, users.email, users.password_hash,
           users.session_version, users.is_active, roles.name AS role
    FROM users
    JOIN roles ON roles.id = users.role_id
    WHERE LOWER(users.email) = LOWER($1)
  `, [email]);
  return result.rows[0] || null;
}

async function findPublicById(id) {
  const result = await pool.query(`
    SELECT users.id, users.display_name AS "displayName", users.email,
           users.username, users.bio, users.avatar_key AS "avatarKey",
           roles.name AS role, users.created_at AS "createdAt"
    FROM users
    JOIN roles ON roles.id = users.role_id
    WHERE users.id = $1 AND users.is_active = TRUE
  `, [id]);
  return result.rows[0] || null;
}

async function findSessionUser(id) {
  const result = await pool.query(`
    SELECT users.id, users.display_name AS "displayName", users.email,
           users.username, users.bio, users.avatar_key AS "avatarKey",
           users.created_at AS "createdAt",
           users.session_version AS "sessionVersion", roles.name AS role
    FROM users
    JOIN roles ON roles.id = users.role_id
    WHERE users.id = $1 AND users.is_active = TRUE
  `, [id]);
  return result.rows[0] || null;
}

async function create({ id, displayName, email, passwordHash }) {
  const result = await pool.query(`
    INSERT INTO users (id, display_name, email, password_hash, role_id)
    SELECT $1, $2, $3, $4, roles.id
    FROM roles
    WHERE roles.name = 'user'
    RETURNING id
  `, [id, displayName, email, passwordHash]);
  return result.rows[0];
}

async function updateProfile(id, { displayName, username, bio, avatarKey, email }) {
  const result = await pool.query(`
    UPDATE users
    SET display_name = COALESCE($2, display_name),
        username = COALESCE($3, username),
        bio = COALESCE($4, bio),
        avatar_key = COALESCE($5, avatar_key),
        email = COALESCE($6, email),
        updated_at = NOW()
    WHERE id = $1 AND is_active = TRUE
    RETURNING id, display_name AS "displayName", username, bio,
              avatar_key AS "avatarKey", email, created_at AS "createdAt"
  `, [id, displayName ?? null, username ?? null, bio ?? null, avatarKey ?? null, email ?? null]);
  return result.rows[0] || null;
}

async function updatePassword(id, passwordHash) {
  const result = await pool.query(`
    UPDATE users
    SET password_hash = $2, session_version = session_version + 1, updated_at = NOW()
    WHERE id = $1 AND is_active = TRUE
    RETURNING id
  `, [id, passwordHash]);
  return result.rows[0] || null;
}

async function getPasswordHash(id) {
  const result = await pool.query("SELECT password_hash FROM users WHERE id = $1 AND is_active = TRUE", [id]);
  return result.rows[0]?.password_hash || null;
}

module.exports = {
  create,
  findByEmail,
  findPublicById,
  findSessionUser,
  getPasswordHash,
  updatePassword,
  updateProfile
};
