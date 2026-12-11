const express = require("express");
const { rateLimit } = require("express-rate-limit");
const authenticate = require("../middleware/authenticate");
const env = require("../config/env");
const { ensureCsrfToken } = require("../middleware/csrf");
const authController = require("../controllers/auth-controller");

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.NODE_ENV === "test",
  handler: (req, res) => {
    res.status(429).json({
      error: {
        code: "AUTH_RATE_LIMITED",
        message: "Too many account requests. Try again later."
      }
    });
  }
});

router.get("/csrf", ensureCsrfToken);
router.get("/me", authController.me);
router.post("/register", authLimiter, authController.register);
router.post("/login", authLimiter, authController.login);
router.post("/logout", authController.logout);
router.patch("/profile", authenticate, authController.updateProfile);
router.patch("/password", authenticate, authController.changePassword);

module.exports = router;
