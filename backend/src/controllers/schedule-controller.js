const { z } = require("zod");
const AppError = require("../errors/app-error");
const parse = require("../validation/parse");
const { uuidSchema } = require("../validation/common");
const { schedulePatchSchema, scheduleSchema } = require("../validation/program-schemas");
const scheduleRepository = require("../repositories/schedule-repository");
const scheduleService = require("../services/schedule-service");
const auditService = require("../services/audit-service");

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
  const schedule = await scheduleService.create(input);
  await auditService.record({
    actor: req.user, action: "schedule.created", entityType: "schedule", entityId: schedule.id,
    details: { programId: input.programId, startsAt: input.startsAt, endsAt: input.endsAt }
  });
  res.status(201).json({ schedule });
}

async function update(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const input = parse(schedulePatchSchema, req.body);
  const schedule = await scheduleService.update(id, input);
  await auditService.record({
    actor: req.user, action: "schedule.updated", entityType: "schedule", entityId: id, details: input
  });
  res.json({ schedule });
}

async function remove(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const removed = await scheduleRepository.remove(id);
  if (!removed) throw new AppError(404, "SCHEDULE_NOT_FOUND", "The schedule entry was not found.");
  await auditService.record({ actor: req.user, action: "schedule.deleted", entityType: "schedule", entityId: id });
  res.status(204).end();
}

module.exports = { create, list, remove, update };
