const express = require("express");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/authorize");
const adminUserController = require("../controllers/admin-user-controller");

const router = express.Router();

router.use(authenticate, requireRole("admin"));
router.get("/", adminUserController.list);
router.patch("/:id", adminUserController.update);
router.delete("/:id", adminUserController.remove);

module.exports = router;
