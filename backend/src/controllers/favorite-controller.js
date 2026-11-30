const parse = require("../validation/parse");
const { uuidSchema } = require("../validation/common");
const favoriteRepository = require("../repositories/favorite-repository");

async function list(req, res) {
  res.json({ favorites: await favoriteRepository.listForUser(req.user.id) });
}

async function add(req, res) {
  const programId = parse(uuidSchema, req.params.programId);
  await favoriteRepository.add(req.user.id, programId);
  res.status(204).end();
}

async function remove(req, res) {
  const programId = parse(uuidSchema, req.params.programId);
  await favoriteRepository.remove(req.user.id, programId);
  res.status(204).end();
}

module.exports = { add, list, remove };
