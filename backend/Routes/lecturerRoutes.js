const express = require("express");

const router = express.Router();

const LecturersContoller = require("../Controllers/lecturersController");

const auth = require("../middleware/auth");

router
  .route("/")
  .get(auth.protect, LecturersContoller.getAllLecturers)
  .post(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    LecturersContoller.createLecturer,
  );

router
  .route("/:id")
  .get(auth.protect, LecturersContoller.getLecturerById)
  .put(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    LecturersContoller.updateLecturer,
  )
  .delete(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    LecturersContoller.deleteLecturer,
  );

module.exports = router;
