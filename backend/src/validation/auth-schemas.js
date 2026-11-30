const { z } = require("zod");
const { emailSchema, passwordSchema } = require("./common");

const profileAvatarKeys = ["coffee", "star", "cat", "ghost", "alien", "berry"];

const registrationSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordSchema
}).strict();

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128)
}).strict();

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema
}).strict();

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9][a-zA-Z0-9_]*$/)
    .transform((value) => value.toLowerCase()).optional(),
  bio: z.string().trim().max(160).optional(),
  avatarKey: z.enum(profileAvatarKeys).optional(),
  email: emailSchema.optional()
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one profile field."
);

module.exports = { loginSchema, passwordChangeSchema, profileAvatarKeys, profileSchema, registrationSchema };
