const express = require("express");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/authorize");
const programController = require("../controllers/program-controller");

const router = express.Router();

router.use(authenticate, requireRole("admin"));
router.get("/", programController.list);
router.post("/", programController.create);
router.patch("/:id", programController.update);
router.delete("/:id", programController.remove);

module.exports = router;
