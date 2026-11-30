const pool = require("../config/database");
const AppError = require("../errors/app-error");

async function list() {
  const result = await pool.query(`
    SELECT users.id, users.display_name AS "displayName", users.email,
           roles.name AS role, users.is_active AS "isActive",
           users.created_at AS "createdAt"
    FROM users
    JOIN roles ON roles.id = users.role_id
    ORDER BY users.created_at DESC
    LIMIT 1000
  `);
  return result.rows;
}

async function update(targetId, actorId, input) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(71642041)");

    const targetResult = await client.query(`
      SELECT users.id, users.is_active, roles.name AS role
      FROM users
      JOIN roles ON roles.id = users.role_id
      WHERE users.id = $1
      FOR UPDATE OF users
    `, [targetId]);
    const target = targetResult.rows[0];
    if (!target) throw new AppError(404, "USER_NOT_FOUND", "The account was not found.");
    if (targetId === actorId) {
      throw new AppError(400, "SELF_ADMIN_CHANGE", "Administrators cannot change their own role or account status.");
    }

    const nextRole = input.role || target.role;
    const nextActive = input.isActive ?? target.is_active;
    const demotesActiveAdmin = target.role === "admin" && target.is_active
      && (nextRole !== "admin" || !nextActive);

    if (demotesActiveAdmin) {
      const admins = await client.query(`
        SELECT users.id
        FROM users
        JOIN roles ON roles.id = users.role_id
        WHERE roles.name = 'admin' AND users.is_active = TRUE
        FOR UPDATE OF users
      `);
      if (admins.rowCount <= 1) {
        throw new AppError(409, "LAST_ADMIN_REQUIRED", "At least one active administrator must remain.");
      }
    }

    const result = await client.query(`
      UPDATE users
      SET role_id = (SELECT id FROM roles WHERE name = $2),
          is_active = $3,
          session_version = session_version + 1,
          updated_at = NOW()
      WHERE id = $1
      RETURNING id, display_name AS "displayName", email, is_active AS "isActive"
    `, [targetId, nextRole, nextActive]);

    await client.query(`
      INSERT INTO admin_audit_log (actor_id, action, entity_type, entity_id, details)
      VALUES ($1, 'user.updated', 'user', $2, $3::jsonb)
    `, [actorId, targetId, JSON.stringify({ role: nextRole, isActive: nextActive })]);

    await client.query("COMMIT");
    return { ...result.rows[0], role: nextRole };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function remove(targetId, actorId) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(71642041)");

    const targetResult = await client.query(`
      SELECT users.id, users.is_active, roles.name AS role
      FROM users
      JOIN roles ON roles.id = users.role_id
      WHERE users.id = $1
      FOR UPDATE OF users
    `, [targetId]);
    const target = targetResult.rows[0];
    if (!target) throw new AppError(404, "USER_NOT_FOUND", "The account was not found.");
    if (targetId === actorId) {
      throw new AppError(400, "SELF_DELETE", "Administrators cannot delete their own account.");
    }

    if (target.role === "admin" && target.is_active) {
      const admins = await client.query(`
        SELECT users.id
        FROM users
        JOIN roles ON roles.id = users.role_id
        WHERE roles.name = 'admin' AND users.is_active = TRUE
        FOR UPDATE OF users
      `);
      if (admins.rowCount <= 1) {
        throw new AppError(409, "LAST_ADMIN_REQUIRED", "At least one active administrator must remain.");
      }
    }

    await client.query(`
      INSERT INTO admin_audit_log (actor_id, action, entity_type, entity_id, details)
      VALUES ($1, 'user.deleted', 'user', $2, '{}'::jsonb)
    `, [actorId, targetId]);
    await client.query("DELETE FROM sessions WHERE sess->>'userId' = $1", [targetId]);
    await client.query("DELETE FROM users WHERE id = $1", [targetId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { list, remove, update };
