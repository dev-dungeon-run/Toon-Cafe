const AppError = require("../errors/app-error");
const programRepository = require("../repositories/program-repository");

async function create(input) {
  try {
    return await programRepository.create(input);
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError(409, "PROGRAM_EXISTS", "A program with that title and type already exists.");
    }
    throw error;
  }
}

async function update(id, input) {
  try {
    const program = await programRepository.update(id, input);
    if (!program) throw new AppError(404, "PROGRAM_NOT_FOUND", "The program was not found.");
    return program;
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError(409, "PROGRAM_EXISTS", "A program with that title and type already exists.");
    }
    throw error;
  }
}

module.exports = { create, update };
