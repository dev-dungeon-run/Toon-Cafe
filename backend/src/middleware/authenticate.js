const AppError = require("../errors/app-error");
const userRepository = require("../repositories/user-repository");

async function authenticate(req, res, next) {
  if (!req.session?.userId) {
    next(new AppError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue."));
    return;
  }

  const user = await userRepository.findSessionUser(req.session.userId);
  if (!user || user.sessionVersion !== req.session.sessionVersion) {
    req.session.destroy((error) => {
      if (error) {
        next(error);
        return;
      }
      next(new AppError(401, "AUTHENTICATION_REQUIRED", "Your session has expired. Sign in again."));
    });
    return;
  }

  req.user = user;
  next();
}

module.exports = authenticate;
