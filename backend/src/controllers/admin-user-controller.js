const { z } = require("zod");
const parse = require("../validation/parse");
const { uuidSchema } = require("../validation/common");
const adminUserRepository = require("../repositories/admin-user-repository");
const { ROLES } = require("../security/permissions");

const updateSchema = z.object({
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide a role or account status."
);

async function list(req, res) {
  res.json({ users: await adminUserRepository.list() });
}

async function update(req, res) {
  const id = parse(uuidSchema, req.params.id);
  const input = parse(updateSchema, req.body);
  res.json({ user: await adminUserRepository.update(id, req.user, input) });
}

async function remove(req, res) {
  const id = parse(uuidSchema, req.params.id);
  await adminUserRepository.remove(id, req.user);
  res.status(204).end();
}

module.exports = { list, remove, update };
