const express = require("express");
const pool = require("../config/database");

const router = express.Router();

router.get("/", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok" });
});

module.exports = router;
