const pool = require("../config/database");
const AppError = require("../errors/app-error");
const auditService = require("../services/audit-service");
const { STAFF_ROLES, can } = require("../security/permissions");

// Serializes role/status changes so two admins can't race past the owner checks.
const USER_ADMIN_LOCK = 71642041;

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

async function lockTarget(client, targetId) {
  await client.query("SELECT pg_advisory_xact_lock($1)", [USER_ADMIN_LOCK]);
  const result = await client.query(`
    SELECT users.id, users.display_name, users.is_active, roles.name AS role
    FROM users
    JOIN roles ON roles.id = users.role_id
    WHERE users.id = $1
    FOR UPDATE OF users
  `, [targetId]);
  const target = result.rows[0];
  if (!target) throw new AppError(404, "USER_NOT_FOUND", "The account was not found.");
  return target;
}

function assertMayManage(actor, target, nextRole) {
  const touchesStaff = STAFF_ROLES.has(target.role) || STAFF_ROLES.has(nextRole);
  if (touchesStaff && !can(actor.role, "users:manage-staff")) {
    throw new AppError(403, "OWNER_REQUIRED", "Only the owner can change admin or owner accounts or give out those roles.");
  }
}

async function assertAnotherActiveOwner(client) {
  const owners = await client.query(`
    SELECT users.id
    FROM users
    JOIN roles ON roles.id = users.role_id
    WHERE roles.name = 'owner' AND users.is_active = TRUE
    FOR UPDATE OF users
  `);
  if (owners.rowCount <= 1) {
    throw new AppError(409, "LAST_OWNER_REQUIRED", "At least one active owner must remain.");
  }
}

async function update(targetId, actor, input) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const target = await lockTarget(client, targetId);
    if (targetId === actor.id) {
      throw new AppError(400, "SELF_ADMIN_CHANGE", "You cannot change your own role or account status.");
    }

    const nextRole = input.role || target.role;
    const nextActive = input.isActive ?? target.is_active;
    assertMayManage(actor, target, nextRole);

    if (target.role === "owner" && target.is_active && (nextRole !== "owner" || !nextActive)) {
      await assertAnotherActiveOwner(client);
    }

    // Bumping session_version signs the person out everywhere, so a new role
    // or a deactivation takes effect immediately.
    const result = await client.query(`
      UPDATE users
      SET role_id = (SELECT id FROM roles WHERE name = $2),
          is_active = $3,
          session_version = session_version + 1,
          updated_at = NOW()
      WHERE id = $1
      RETURNING id, display_name AS "displayName", email, is_active AS "isActive", created_at AS "createdAt"
    `, [targetId, nextRole, nextActive]);

    await auditService.record({
      actor,
      action: "user.updated",
      entityType: "user",
      entityId: targetId,
      entityLabel: target.display_name,
      details: {
        from: { role: target.role, isActive: target.is_active },
        to: { role: nextRole, isActive: nextActive }
      }
    }, client);

    await client.query("COMMIT");
    return { ...result.rows[0], role: nextRole };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function remove(targetId, actor) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const target = await lockTarget(client, targetId);
    if (targetId === actor.id) {
      throw new AppError(400, "SELF_DELETE", "You cannot delete your own account here.");
    }
    assertMayManage(actor, target, target.role);
    if (target.role === "owner" && target.is_active) await assertAnotherActiveOwner(client);

    await auditService.record({
      actor,
      action: "user.deleted",
      entityType: "user",
      entityId: targetId,
      entityLabel: target.display_name,
      details: { role: target.role }
    }, client);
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
