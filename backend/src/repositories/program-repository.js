const { randomUUID } = require("node:crypto");
const pool = require("../config/database");

async function list({ type, search, favoriteUserId } = {}) {
  const conditions = [];
  const values = [];

  if (type) {
    values.push(type);
    conditions.push(`programs.type = $${values.length}`);
  }
  if (search) {
    values.push(`%${search}%`);
    conditions.push(`programs.title ILIKE $${values.length}`);
  }
  if (favoriteUserId) {
    values.push(favoriteUserId);
    conditions.push(`EXISTS (
      SELECT 1 FROM favorites
      WHERE favorites.program_id = programs.id AND favorites.user_id = $${values.length}
    )`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query(`
    SELECT programs.id, programs.type, programs.title, programs.description,
           programs.genres, programs.image_url AS "imageUrl",
           programs.created_at AS "createdAt", programs.updated_at AS "updatedAt",
           COALESCE(
             JSON_AGG(JSON_BUILD_OBJECT(
               'id', schedules.id,
               'startsAt', schedules.starts_at,
               'endsAt', schedules.ends_at
             ) ORDER BY schedules.starts_at) FILTER (WHERE schedules.id IS NOT NULL),
             '[]'::json
           ) AS schedules
    FROM programs
    LEFT JOIN schedules ON schedules.program_id = programs.id
    ${where}
    GROUP BY programs.id
    ORDER BY programs.title
  `, values);

  return result.rows;
}

async function findById(id) {
  const result = await pool.query(`
    SELECT programs.id, programs.type, programs.title, programs.description,
           programs.genres, programs.image_url AS "imageUrl",
           programs.created_at AS "createdAt", programs.updated_at AS "updatedAt"
    FROM programs
    WHERE programs.id = $1
  `, [id]);
  return result.rows[0] || null;
}

async function create(input) {
  const result = await pool.query(`
    INSERT INTO programs (id, type, title, description, genres, image_url)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING id, type, title, description, genres, image_url AS "imageUrl",
              created_at AS "createdAt", updated_at AS "updatedAt"
  `, [randomUUID(), input.type, input.title, input.description, input.genres, input.imageUrl]);
  return result.rows[0];
}

async function update(id, input) {
  const columnMap = {
    type: "type",
    title: "title",
    description: "description",
    genres: "genres",
    imageUrl: "image_url"
  };
  const assignments = [];
  const values = [id];

  Object.entries(input).forEach(([field, value]) => {
    values.push(value);
    assignments.push(`${columnMap[field]} = $${values.length}`);
  });
  assignments.push("updated_at = NOW()");

  const result = await pool.query(`
    UPDATE programs
    SET ${assignments.join(", ")}
    WHERE id = $1
    RETURNING id, type, title, description, genres, image_url AS "imageUrl",
              created_at AS "createdAt", updated_at AS "updatedAt"
  `, values);
  return result.rows[0] || null;
}

async function remove(id) {
  const result = await pool.query("DELETE FROM programs WHERE id = $1 RETURNING id", [id]);
  return Boolean(result.rowCount);
}

module.exports = { create, findById, list, remove, update };
