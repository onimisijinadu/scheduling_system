const express = require("express");

const router = express.Router();

const LecturersContoller = require("../controllers/lecturersController");

const auth = require("../middleware/auth");

router.get("/my-profile", auth.protect, LecturersContoller.getMyProfile);

router
  .route("/")
  .get(auth.protect, LecturersContoller.getAllLecturers)
  .post(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    LecturersContoller.createLecturer,
  );

router
  .route("/:id")
  .get(auth.protect, LecturersContoller.getLecturerById)
  .put(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    LecturersContoller.updateLecturer,
  )
  .delete(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    LecturersContoller.deleteLecturer,
  );

module.exports = router;
