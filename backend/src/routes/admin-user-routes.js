const express = require("express");
const authenticate = require("../middleware/authenticate");
const requirePermission = require("../middleware/require-permission");
const adminUserController = require("../controllers/admin-user-controller");

const router = express.Router();

router.use(authenticate);
router.get("/", requirePermission("users:view"), adminUserController.list);
router.patch("/:id", requirePermission("users:manage"), adminUserController.update);
router.delete("/:id", requirePermission("users:manage"), adminUserController.remove);

module.exports = router;
