const express = require("express");

const router = express.Router();

const adjustmentLogController = require("../controllers/adjustmentLogController");

const auth = require("../middleware/auth");

router
  .route("/")
  .get(auth.protect, adjustmentLogController.getRecentAdjustments);

module.exports = router;
