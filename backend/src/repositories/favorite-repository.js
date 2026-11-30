const pool = require("../config/database");
const programRepository = require("./program-repository");
const AppError = require("../errors/app-error");

async function listForUser(userId) {
  return programRepository.list({ favoriteUserId: userId });
}

async function add(userId, programId) {
  const result = await pool.query(`
    INSERT INTO favorites (user_id, program_id)
    SELECT $1, programs.id
    FROM programs
    WHERE programs.id = $2
    ON CONFLICT (user_id, program_id) DO NOTHING
    RETURNING program_id
  `, [userId, programId]);

  if (result.rowCount === 0) {
    const program = await programRepository.findById(programId);
    if (!program) throw new AppError(404, "PROGRAM_NOT_FOUND", "The program was not found.");
  }
}

async function remove(userId, programId) {
  await pool.query("DELETE FROM favorites WHERE user_id = $1 AND program_id = $2", [userId, programId]);
}

module.exports = { add, listForUser, remove };
