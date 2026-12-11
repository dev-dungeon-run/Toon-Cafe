// The one place that decides what each role may do. Every admin route checks a
// permission from this list (middleware/require-permission.js); the frontend only
// uses the same list to decide what to show.

const ROLES = Object.freeze(["owner", "admin", "editor", "user"]);

const ROLE_LABELS = Object.freeze({
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  user: "Member"
});

const PERMISSIONS = Object.freeze({
  // Open the admin dashboard at all.
  "dashboard:view": ["owner", "admin", "editor"],
  // Shows, movies, airing times, menu, stickers, banners, announcements, media.
  "content:manage": ["owner", "admin", "editor"],
  // See and manage member and editor accounts.
  "users:view": ["owner", "admin"],
  "users:manage": ["owner", "admin"],
  // Change admin/owner accounts or grant those roles.
  "users:manage-staff": ["owner"],
  // Branding, appearance and application settings.
  "settings:manage": ["owner", "admin"],
  // Read the activity log.
  "audit:view": ["owner", "admin"]
});

// Roles that only an owner may give out or change.
const STAFF_ROLES = new Set(["owner", "admin"]);

function can(role, permission) {
  return Boolean(PERMISSIONS[permission]?.includes(role));
}

function permissionsFor(role) {
  return Object.keys(PERMISSIONS).filter((permission) => can(role, permission));
}

module.exports = { PERMISSIONS, ROLES, ROLE_LABELS, STAFF_ROLES, can, permissionsFor };
