const express = require("express");

const coursesController = require("../Controllers/coursesController");
const auth = require("../middleware/auth");

const router = express.Router();

router
  .route("/")
  .get(auth.protect, coursesController.getAllCourses)
  .post(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    coursesController.createCourse,
  );

router
  .route("/:id")
  .get(auth.protect, coursesController.getCourseById)
  .put(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    coursesController.updateCourse,
  )
  .delete(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    coursesController.deleteCourse,
  );

// router.route("/:id/lecturers").post(coursesController.assignLecturerToCourse);

router
  .route("/:id/lecturer/:lecturer_id")
  .delete(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    coursesController.removeLectuer,
  );

module.exports = router;
