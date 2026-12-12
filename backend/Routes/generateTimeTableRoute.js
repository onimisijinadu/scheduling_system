const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const examTimetableController = require("../controllers/examTimetableController");

router.route("/").get(auth.protect, examTimetableController.getExamTimeTable);

router
  .route("/generate")
  .post(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    examTimetableController.generateExamTimeTable,
  );

module.exports = router;
