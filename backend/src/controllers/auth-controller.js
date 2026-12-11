const AppError = require("../errors/app-error");
const parse = require("../validation/parse");
const {
  loginSchema,
  passwordChangeSchema,
  profileSchema,
  registrationSchema
} = require("../validation/auth-schemas");
const authService = require("../services/auth-service");
const { destroySession } = require("../services/session-service");
const userRepository = require("../repositories/user-repository");
const auditService = require("../services/audit-service");

async function register(req, res) {
  const input = parse(registrationSchema, req.body);
  const user = await authService.register(req, input);
  res.status(201).json({ user });
}

async function login(req, res) {
  const input = parse(loginSchema, req.body);
  const user = await authService.login(req, input);
  res.json({ user });
}

async function logout(req, res) {
  const user = await authService.currentUser(req);
  if (user) {
    await auditService.recordSafely({
      actor: user, action: "auth.logout", entityType: "user", entityId: user.id, entityLabel: user.displayName
    });
  }
  await destroySession(req);
  res.clearCookie("toon.sid", { httpOnly: true, sameSite: "lax", secure: req.secure });
  res.status(204).end();
}

async function me(req, res) {
  res.json({ user: await authService.currentUser(req) });
}

async function updateProfile(req, res) {
  const input = parse(profileSchema, req.body);
  try {
    const user = await userRepository.updateProfile(req.user.id, input);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "The account was not found.");
    res.json({ user: { ...user, role: req.user.role } });
  } catch (error) {
    if (error.code === "23505" && error.constraint === "users_email_lower_unique") {
      throw new AppError(409, "EMAIL_IN_USE", "An account with that email already exists.");
    }
    if (error.code === "23505" && error.constraint === "users_username_lower_unique") {
      throw new AppError(409, "USERNAME_IN_USE", "That username is already taken.");
    }
    throw error;
  }
}

async function changePassword(req, res) {
  const input = parse(passwordChangeSchema, req.body);
  if (input.currentPassword === input.newPassword) {
    throw new AppError(400, "PASSWORD_UNCHANGED", "Choose a new password different from the current one.");
  }
  await authService.changePassword(req.user.id, input);
  await destroySession(req);
  res.clearCookie("toon.sid", { httpOnly: true, sameSite: "lax", secure: req.secure });
  res.status(204).end();
}

module.exports = { changePassword, login, logout, me, register, updateProfile };
