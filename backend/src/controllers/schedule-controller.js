const { z } = require("zod");
const AppError = require("../errors/app-error");
const parse = require("../validation/parse");
const { uuidSchema } = require("../validation/common");
const { schedulePatchSchema, scheduleSchema } = require("../validation/program-schemas");
const scheduleRepository = require("../repositories/schedule-repository");
const scheduleService = require("../services/schedule-service");

const listQuerySchema = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  programId: uuidSchema.optional()
}).strict().refine(
  (query) => !query.from || !query.to || new Date(query.to) > new Date(query.from),
  { message: "'to' must be later than 'from'.", path: ["to"] }
);

async function list(req, res) {
  const query = parse(listQuerySchema, req.query);
  res.json({ schedules: await scheduleRepository.list(query) });
}

async function create(req, res) {
  const input = parse(scheduleSchema, req.body);
  res.status(201).json({ schedule: await scheduleService.create(input) });
}

async function update(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const input = parse(schedulePatchSchema, req.body);
  res.json({ schedule: await scheduleService.update(id, input) });
}

async function remove(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const removed = await scheduleRepository.remove(id);
  if (!removed) throw new AppError(404, "SCHEDULE_NOT_FOUND", "The schedule entry was not found.");
  res.status(204).end();
}

module.exports = { create, list, remove, update };
