// Demo mode: lets visitors of the static site (GitHub Pages, no server) try the
// member and admin experience. Everything lives in this browser's localStorage;
// nothing is sent anywhere and nothing is a real account. When the real café
// server is reachable, api.js never uses this module.
import { ApiError } from "./api.js";
import { PROGRAM_CATALOG } from "./catalog.js";

const SESSION_KEY = "toon-demo-session";
const profileKey = (role) => `toon-demo-profile-${role}`;
const favoritesKey = (role) => `toon-demo-favorites-${role}`;

const DEMO_USERS = {
  admin: {
    id: "demo-admin",
    role: "admin",
    displayName: "Toon Café Admin",
    email: "admin@tooncafe.test",
    username: "tooncafe_admin",
    bio: "Keeper of the remote. Schedules the cartoons and keeps the guide tidy.",
    avatarKey: "star",
    createdAt: "2026-01-15T12:00:00.000Z"
  },
  user: {
    id: "demo-member",
    role: "user",
    displayName: "Toon Fan",
    email: "member@tooncafe.test",
    username: "toonfan",
    bio: "Saturday-morning cartoons and a big cup of cocoa.",
    avatarKey: "cat",
    createdAt: "2026-03-02T12:00:00.000Z"
  },
  user2: {
    id: "demo-member-2",
    role: "user",
    displayName: "Popcorn Pal",
    email: "member2@tooncafe.test",
    username: "popcornpal",
    bio: "Movie nights, extra butter, and every animated film ever made.",
    avatarKey: "ghost",
    createdAt: "2026-05-20T12:00:00.000Z"
  }
};

// The test credentials listed in the README. They are public on purpose: on the
// static site they only open a demo account that lives in this browser. The same
// emails and passwords are what `npm run db:seed-users` uses for local development.
const DEMO_LOGINS = {
  "admin@tooncafe.test": { password: "ToonCafeAdmin2026!", account: "admin" },
  "member@tooncafe.test": { password: "ToonCafeMember1!", account: "user" },
  "member2@tooncafe.test": { password: "ToonCafeMember2!", account: "user2" }
};

export function demoAccountFor(email, password) {
  const login = DEMO_LOGINS[String(email || "").trim().toLowerCase()];
  return login && login.password === password ? login.account : null;
}

const AVATAR_KEYS = new Set(["coffee", "star", "cat", "ghost", "alien", "berry"]);

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the demo simply won't remember the change.
  }
}

export function demoRole() {
  const account = read(SESSION_KEY, null);
  return Object.hasOwn(DEMO_USERS, account) ? account : null;
}

export const isDemoActive = () => demoRole() !== null;

export function startDemo(role) {
  if (!DEMO_USERS[role]) throw new Error("Unknown demo account.");
  write(SESSION_KEY, role);
}

export function endDemo() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing to clear.
  }
}

function demoUser(role = demoRole()) {
  if (!role) return null;
  return { ...DEMO_USERS[role], ...read(profileKey(role), {}), role: DEMO_USERS[role].role, demo: true, isActive: true };
}

const readOnly = (message = "This is a demo, so changes like this aren't saved.") =>
  new ApiError(403, "DEMO_READ_ONLY", message);

function favoritePrograms(role) {
  const ids = new Set(read(favoritesKey(role), []));
  return PROGRAM_CATALOG.filter((program) => ids.has(program.id));
}

// Answers the same paths as the Express API, for the parts the demo supports.
export function demoRequest(path, method, body) {
  const role = demoRole();
  const route = String(path).replace(/^\/+/, "");

  if (route === "auth/me" && method === "GET") return { user: demoUser(role) };
  if (route === "auth/logout") {
    endDemo();
    return null;
  }
  if (route === "programs" && method === "GET") return { programs: PROGRAM_CATALOG, demo: true };
  if (!role) throw new ApiError(401, "AUTH_REQUIRED", "Please log in first.");

  if (route === "auth/profile" && method === "PATCH") {
    if (body?.email !== undefined) throw readOnly("Demo accounts can't change their email.");
    const changes = {};
    if (typeof body?.displayName === "string") {
      const displayName = body.displayName.trim();
      if (displayName.length < 2 || displayName.length > 80) throw new ApiError(400, "VALIDATION_ERROR", "Display name must be 2–80 characters.");
      changes.displayName = displayName;
    }
    if (typeof body?.username === "string") {
      if (!/^[A-Za-z0-9][A-Za-z0-9_]{2,29}$/.test(body.username)) {
        throw new ApiError(400, "VALIDATION_ERROR", "Usernames are 3–30 letters, numbers, or underscores.");
      }
      changes.username = body.username.toLowerCase();
    }
    if (typeof body?.bio === "string") changes.bio = body.bio.slice(0, 160);
    if (AVATAR_KEYS.has(body?.avatarKey)) changes.avatarKey = body.avatarKey;
    write(profileKey(role), { ...read(profileKey(role), {}), ...changes });
    return { user: demoUser(role) };
  }
  if (route === "auth/password") throw readOnly("Demo accounts can't change their password.");

  if (route === "favorites" && method === "GET") return { favorites: favoritePrograms(role) };
  const favoriteMatch = route.match(/^favorites\/([^/]+)$/);
  if (favoriteMatch) {
    const id = decodeURIComponent(favoriteMatch[1]);
    const ids = new Set(read(favoritesKey(role), []));
    if (method === "PUT") ids.add(id);
    if (method === "DELETE") ids.delete(id);
    write(favoritesKey(role), [...ids]);
    return null;
  }

  if (route.startsWith("admin/")) {
    if (role !== "admin") throw new ApiError(403, "FORBIDDEN", "Administrator access is required.");
    if (method !== "GET") throw readOnly("The demo control room is look-only: changes aren't saved.");
    if (route === "admin/programs") return { programs: PROGRAM_CATALOG };
    if (route === "admin/schedules") return { schedules: [] };
    if (route === "admin/users") return { users: Object.keys(DEMO_USERS).map((account) => demoUser(account)) };
  }

  throw new ApiError(503, "API_UNAVAILABLE", "This part needs the Toon Café server, which isn't connected on this preview.");
}
