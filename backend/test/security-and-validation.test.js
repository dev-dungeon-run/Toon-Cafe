const test = require("node:test");
const assert = require("node:assert/strict");
const AppError = require("../src/errors/app-error");
const requireRole = require("../src/middleware/authorize");
const { csrfProtection } = require("../src/middleware/csrf");
const { profileSchema, registrationSchema } = require("../src/validation/auth-schemas");
const {
  programSchema,
  schedulePatchSchema,
  scheduleSchema
} = require("../src/validation/program-schemas");

function runCsrf(method, token, expectedToken) {
  let nextError;
  csrfProtection({
    method,
    session: expectedToken ? { csrfToken: expectedToken } : {},
    get: () => token
  }, {}, (error) => {
    nextError = error;
  });
  return nextError;
}

test("CSRF middleware allows safe methods and requires a matching session token for writes", () => {
  assert.equal(runCsrf("GET", undefined, undefined), undefined);
  assert.equal(runCsrf("POST", undefined, "token-value")?.code, "CSRF_TOKEN_REQUIRED");
  assert.equal(runCsrf("POST", "other-token", "token-value")?.code, "CSRF_TOKEN_INVALID");
  assert.equal(runCsrf("DELETE", "token-value", "token-value"), undefined);
});

test("role middleware denies regular users and permits the requested administrator role", () => {
  const middleware = requireRole("admin");
  let denied;
  middleware({ user: { role: "user" } }, {}, (error) => {
    denied = error;
  });
  assert.ok(denied instanceof AppError);
  assert.equal(denied.status, 403);

  let allowed = false;
  middleware({ user: { role: "admin" } }, {}, () => {
    allowed = true;
  });
  assert.equal(allowed, true);
});

test("program validation only accepts local image paths and known program types", () => {
  const valid = programSchema.safeParse({
    type: "show",
    title: "Test show",
    imageUrl: "/images/showTimesImg/airingShows/AdventureTime2.jpg"
  });
  assert.equal(valid.success, true);

  const externalImage = programSchema.safeParse({
    type: "movie",
    title: "Test movie",
    imageUrl: "https://example.invalid/poster.jpg"
  });
  assert.equal(externalImage.success, false);

  const invalidType = programSchema.safeParse({ type: "episode", title: "Test" });
  assert.equal(invalidType.success, false);
});

test("public registration normalizes email and never accepts a caller-selected role", () => {
  const accepted = registrationSchema.safeParse({
    displayName: "Cartoon Fan",
    email: " FAN@example.com ",
    password: "a-very-long-passphrase"
  });
  assert.equal(accepted.success, true);
  assert.equal(accepted.data.email, "fan@example.com");

  const privilegeEscalation = registrationSchema.safeParse({
    displayName: "Cartoon Fan",
    email: "fan@example.com",
    password: "a-very-long-passphrase",
    role: "admin"
  });
  assert.equal(privilegeEscalation.success, false);
});

test("profile updates normalize usernames and only accept configured avatar choices", () => {
  const accepted = profileSchema.safeParse({
    username: "  Cartoon_Fan  ",
    bio: "Living on coffee and cartoons.",
    avatarKey: "coffee"
  });
  assert.equal(accepted.success, true);
  assert.equal(accepted.data.username, "cartoon_fan");

  assert.equal(profileSchema.safeParse({ username: "not a username" }).success, false);
  assert.equal(profileSchema.safeParse({ avatarKey: "untrusted-image-url" }).success, false);
  assert.equal(profileSchema.safeParse({}).success, false);
});

test("schedule validation rejects inverted ranges but permits partial edits", () => {
  const invalid = scheduleSchema.safeParse({
    programId: "0f7608db-c3e5-4e1f-b2f6-39817600a001",
    startsAt: "2026-11-30T18:00:00Z",
    endsAt: "2026-11-30T17:00:00Z"
  });
  assert.equal(invalid.success, false);

  const partial = schedulePatchSchema.safeParse({ startsAt: "2026-11-30T18:00:00Z" });
  assert.equal(partial.success, true);
});
