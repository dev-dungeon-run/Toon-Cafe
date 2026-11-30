const express = require("express");
const programController = require("../controllers/program-controller");

const router = express.Router();

router.get("/", programController.list);
router.get("/:id", programController.get);

module.exports = router;
