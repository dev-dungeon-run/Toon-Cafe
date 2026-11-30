const { randomBytes, timingSafeEqual } = require("node:crypto");
const AppError = require("../errors/app-error");

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

function ensureCsrfToken(req, res) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString("base64url");
  }
  res.json({ csrfToken: req.session.csrfToken });
}

function csrfProtection(req, res, next) {
  if (safeMethods.has(req.method)) {
    next();
    return;
  }

  const expected = req.session?.csrfToken;
  const supplied = req.get("x-csrf-token");

  if (!expected || !supplied) {
    next(new AppError(403, "CSRF_TOKEN_REQUIRED", "A valid CSRF token is required."));
    return;
  }

  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  if (expectedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(expectedBuffer, suppliedBuffer)) {
    next(new AppError(403, "CSRF_TOKEN_INVALID", "The CSRF token is invalid or expired."));
    return;
  }

  next();
}

module.exports = { ensureCsrfToken, csrfProtection };
