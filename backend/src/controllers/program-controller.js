const { z } = require("zod");
const AppError = require("../errors/app-error");
const parse = require("../validation/parse");
const { uuidSchema } = require("../validation/common");
const { programPatchSchema, programSchema } = require("../validation/program-schemas");
const programRepository = require("../repositories/program-repository");
const programService = require("../services/program-service");
const auditService = require("../services/audit-service");

const listQuerySchema = z.object({
  type: z.enum(["show", "movie"]).optional(),
  q: z.string().trim().max(100).optional()
}).strict();

async function list(req, res) {
  const query = parse(listQuerySchema, req.query);
  res.json({ programs: await programRepository.list({ type: query.type, search: query.q }) });
}

async function get(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const program = await programRepository.findById(id);
  if (!program) throw new AppError(404, "PROGRAM_NOT_FOUND", "The program was not found.");
  res.json({ program });
}

async function create(req, res) {
  const input = parse(programSchema, req.body);
  const program = await programService.create(input);
  await auditService.record({
    actor: req.user, action: "program.created", entityType: "program",
    entityId: program.id, entityLabel: program.title, details: { type: program.type }
  });
  res.status(201).json({ program });
}

async function update(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const input = parse(programPatchSchema, req.body);
  const program = await programService.update(id, input);
  await auditService.record({
    actor: req.user, action: "program.updated", entityType: "program",
    entityId: program.id, entityLabel: program.title, details: { fields: Object.keys(input) }
  });
  res.json({ program });
}

async function remove(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const program = await programRepository.findById(id);
  const removed = program && await programRepository.remove(id);
  if (!removed) throw new AppError(404, "PROGRAM_NOT_FOUND", "The program was not found.");
  await auditService.record({
    actor: req.user, action: "program.deleted", entityType: "program",
    entityId: id, entityLabel: program.title, details: { type: program.type }
  });
  res.status(204).end();
}

module.exports = { create, get, list, remove, update };
