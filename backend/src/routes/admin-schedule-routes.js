const express = require("express");
const authenticate = require("../middleware/authenticate");
const requirePermission = require("../middleware/require-permission");
const scheduleController = require("../controllers/schedule-controller");

const router = express.Router();

router.use(authenticate, requirePermission("content:manage"));
router.get("/", scheduleController.list);
router.post("/", scheduleController.create);
router.patch("/:id", scheduleController.update);
router.delete("/:id", scheduleController.remove);

module.exports = router;
