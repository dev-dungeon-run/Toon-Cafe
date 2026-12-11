const AppError = require("../errors/app-error");
const { can } = require("../security/permissions");

// Use after `authenticate`: rejects the request unless the signed-in user's role
// has the given permission.
function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user || !can(req.user.role, permission)) {
      next(new AppError(403, "FORBIDDEN", "You do not have permission to perform this action."));
      return;
    }
    next();
  };
}

module.exports = requirePermission;
