const express = require("express");
const authenticate = require("../middleware/authenticate");
const favoriteController = require("../controllers/favorite-controller");

const router = express.Router();

router.use(authenticate);
router.get("/", favoriteController.list);
router.put("/:programId", favoriteController.add);
router.delete("/:programId", favoriteController.remove);

module.exports = router;
