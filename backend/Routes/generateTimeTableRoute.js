const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const examTimetableController = require("../controllers/examTimetableController");
const invigilationController = require("../controllers/invigilationController");

router.route("/").get(auth.protect, examTimetableController.getExamTimeTable);

router
  .route("/generate")
  .post(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    examTimetableController.generateExamTimeTable,
  );

router
  .route("/invigilation_roster")
  .get(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    invigilationController.getInvigilationRoster,
  );

module.exports = router;
