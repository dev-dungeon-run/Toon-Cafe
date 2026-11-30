const { z } = require("zod");

const uuidSchema = z.string().uuid().transform((value) => value.toLowerCase());
const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());
const passwordSchema = z.string()
  .min(12, "Use at least 12 characters.")
  .max(128, "Password must be 128 characters or fewer.");

module.exports = { emailSchema, passwordSchema, uuidSchema };
