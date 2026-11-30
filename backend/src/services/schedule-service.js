const AppError = require("../errors/app-error");
const scheduleRepository = require("../repositories/schedule-repository");

async function create(input) {
  try {
    return await scheduleRepository.create(input);
  } catch (error) {
    if (error.code === "23503") {
      throw new AppError(400, "PROGRAM_NOT_FOUND", "The selected program does not exist.");
    }
    throw error;
  }
}

async function update(id, input) {
  try {
    const current = await scheduleRepository.findById(id);
    if (!current) throw new AppError(404, "SCHEDULE_NOT_FOUND", "The schedule entry was not found.");
    const startsAt = input.startsAt || current.startsAt;
    const endsAt = input.endsAt || current.endsAt;
    if (new Date(endsAt) <= new Date(startsAt)) {
      throw new AppError(400, "INVALID_SCHEDULE_RANGE", "End time must be after start time.");
    }

    const schedule = await scheduleRepository.update(id, input);
    if (!schedule) throw new AppError(404, "SCHEDULE_NOT_FOUND", "The schedule entry was not found.");
    return schedule;
  } catch (error) {
    if (error.code === "23503") {
      throw new AppError(400, "PROGRAM_NOT_FOUND", "The selected program does not exist.");
    }
    throw error;
  }
}

module.exports = { create, update };
