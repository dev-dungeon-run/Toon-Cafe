const { randomUUID } = require("node:crypto");
const pool = require("../config/database");

async function list({ from, to, programId } = {}) {
  const conditions = [];
  const values = [];

  if (from) {
    values.push(from);
    conditions.push(`schedules.starts_at >= $${values.length}`);
  }
  if (to) {
    values.push(to);
    conditions.push(`schedules.starts_at < $${values.length}`);
  }
  if (programId) {
    values.push(programId);
    conditions.push(`schedules.program_id = $${values.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query(`
    SELECT schedules.id, schedules.program_id AS "programId",
           schedules.starts_at AS "startsAt", schedules.ends_at AS "endsAt",
           programs.type, programs.title, programs.image_url AS "imageUrl"
    FROM schedules
    JOIN programs ON programs.id = schedules.program_id
    ${where}
    ORDER BY schedules.starts_at
    LIMIT 500
  `, values);
  return result.rows;
}

async function create(input) {
  const result = await pool.query(`
    INSERT INTO schedules (id, program_id, starts_at, ends_at)
    VALUES ($1, $2, $3, $4)
    RETURNING id, program_id AS "programId", starts_at AS "startsAt", ends_at AS "endsAt"
  `, [randomUUID(), input.programId, input.startsAt, input.endsAt]);
  return result.rows[0];
}

async function findById(id) {
  const result = await pool.query(`
    SELECT id, program_id AS "programId",
           starts_at AS "startsAt", ends_at AS "endsAt"
    FROM schedules
    WHERE id = $1
  `, [id]);
  return result.rows[0] || null;
}

async function update(id, input) {
  const values = [id];
  const assignments = [];
  const columnMap = { programId: "program_id", startsAt: "starts_at", endsAt: "ends_at" };

  Object.entries(input).forEach(([field, value]) => {
    values.push(value);
    assignments.push(`${columnMap[field]} = $${values.length}`);
  });

  const result = await pool.query(`
    UPDATE schedules
    SET ${assignments.join(", ")}
    WHERE id = $1
    RETURNING id, program_id AS "programId", starts_at AS "startsAt", ends_at AS "endsAt"
  `, values);
  return result.rows[0] || null;
}

async function remove(id) {
  const result = await pool.query("DELETE FROM schedules WHERE id = $1 RETURNING id", [id]);
  return Boolean(result.rowCount);
}

module.exports = { create, findById, list, remove, update };
