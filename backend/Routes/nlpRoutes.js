const express = require("express");

const router = express.Router();

const nlpController = require("../controllers/nlpController");

const auth = require("../middleware/auth");

router
  .route("/")
  .post(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    nlpController.executeNlpCommand,
  );

module.exports = router;
