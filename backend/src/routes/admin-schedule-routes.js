const express = require("express");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/authorize");
const scheduleController = require("../controllers/schedule-controller");

const router = express.Router();

router.use(authenticate, requireRole("admin"));
router.get("/", scheduleController.list);
router.post("/", scheduleController.create);
router.patch("/:id", scheduleController.update);
router.delete("/:id", scheduleController.remove);

module.exports = router;
