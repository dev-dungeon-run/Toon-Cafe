const { randomUUID } = require("node:crypto");
const argon2 = require("argon2");
const pool = require("../config/database");
const AppError = require("../errors/app-error");
const userRepository = require("../repositories/user-repository");
const { establishSession } = require("./session-service");

const argonOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1
};

async function register(req, input) {
  const passwordHash = await argon2.hash(input.password, argonOptions);
  const userId = randomUUID();

  try {
    await userRepository.create({
      id: userId,
      displayName: input.displayName,
      email: input.email,
      passwordHash
    });
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError(409, "EMAIL_IN_USE", "An account with that email already exists.");
    }
    throw error;
  }

  await establishSession(req, userId, 0);
  return userRepository.findPublicById(userId);
}

async function login(req, input) {
  const user = await userRepository.findByEmail(input.email);
  const passwordMatches = user ? await argon2.verify(user.password_hash, input.password) : false;

  if (!user || !user.is_active || !passwordMatches) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  await establishSession(req, user.id, user.session_version);
  return userRepository.findPublicById(user.id);
}

async function currentUser(req) {
  if (!req.session.userId) return null;
  const user = await userRepository.findSessionUser(req.session.userId);
  if (!user || user.sessionVersion !== req.session.sessionVersion) return null;
  return {
    id: user.id,
    displayName: user.displayName,
    username: user.username,
    bio: user.bio,
    avatarKey: user.avatarKey,
    createdAt: user.createdAt,
    email: user.email,
    role: user.role
  };
}

async function changePassword(userId, input) {
  const currentHash = await userRepository.getPasswordHash(userId);
  if (!currentHash || !(await argon2.verify(currentHash, input.currentPassword))) {
    throw new AppError(400, "CURRENT_PASSWORD_INVALID", "Current password is incorrect.");
  }

  const passwordHash = await argon2.hash(input.newPassword, argonOptions);
  await userRepository.updatePassword(userId, passwordHash);
}

module.exports = { changePassword, currentUser, login, register };
