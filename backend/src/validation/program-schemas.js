const { z } = require("zod");

const imageUrlSchema = z.string().trim().max(512).refine(
  (value) => value === "" || (/^\/images\/[A-Za-z0-9._/-]+$/.test(value) && !value.includes("..")),
  "Choose an image from the local images directory."
);

const programSchema = z.object({
  type: z.enum(["show", "movie"]),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(10000).default(""),
  genres: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  imageUrl: imageUrlSchema.default("")
}).strict();

const programPatchSchema = programSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one program field."
);

const scheduleFieldsSchema = z.object({
  programId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true })
}).strict();

const scheduleSchema = scheduleFieldsSchema.refine(
  (value) => new Date(value.endsAt) > new Date(value.startsAt),
  { message: "End time must be after start time.", path: ["endsAt"] }
);

const schedulePatchSchema = scheduleFieldsSchema.partial()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one schedule field.")
  .refine(
    (value) => !value.startsAt || !value.endsAt || new Date(value.endsAt) > new Date(value.startsAt),
    { message: "End time must be after start time.", path: ["endsAt"] }
  );

module.exports = { imageUrlSchema, programPatchSchema, programSchema, schedulePatchSchema, scheduleSchema };
