const pool = require("../config/database");

// Keys that must never be written to the audit log, at any depth.
const SENSITIVE_KEY = /pass(word)?|token|secret|hash|session|cookie|csrf|authorization/i;
const MAX_STRING = 500;

function sanitize(value, depth = 0) {
  if (value === null || value === undefined) return value ?? null;
  if (depth > 4) return "[…]";
  if (typeof value === "string") return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}…` : value;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitize(item, depth + 1));

  const clean = {};
  for (const [key, item] of Object.entries(value)) {
    clean[key] = SENSITIVE_KEY.test(key) ? "[redacted]" : sanitize(item, depth + 1);
  }
  return clean;
}

// Appends one entry. Pass a transaction client as `executor` to log inside the
// same transaction as the change; otherwise the shared pool is used.
async function record(entry, executor = pool) {
  const { actor = null, action, entityType, entityId = null, entityLabel = null, details = {} } = entry;
  await executor.query(`
    INSERT INTO admin_audit_log (actor_id, actor_label, action, entity_type, entity_id, entity_label, details)
    VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
  `, [
    actor?.id ?? null,
    actor?.displayName ? String(actor.displayName).slice(0, 120) : null,
    action,
    entityType,
    entityId === null || entityId === undefined ? null : String(entityId),
    entityLabel ? String(entityLabel).slice(0, 200) : null,
    JSON.stringify(sanitize(details))
  ]);
}

// For events where a logging failure must never block the user (e.g. logins).
async function recordSafely(entry) {
  try {
    await record(entry);
  } catch (error) {
    console.error("Could not write audit log entry.", error.message);
  }
}

module.exports = { record, recordSafely, sanitize };
