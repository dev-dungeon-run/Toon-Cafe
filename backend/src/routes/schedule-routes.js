const express = require("express");
const scheduleController = require("../controllers/schedule-controller");

const router = express.Router();

router.get("/", scheduleController.list);

module.exports = router;
