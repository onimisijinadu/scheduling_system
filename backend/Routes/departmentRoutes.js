const express = require("express");

const departmentController = require("../Controllers/departmentsController");

const auth = require("../middleware/auth");

const router = express.Router();

router
  .route("/")
  .get(departmentController.getAllDepartments)
  .post(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    departmentController.createDepartments,
  );

router
  .route("/:id")
  .get(auth.protect, departmentController.getDepartmentById)
  .put(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    departmentController.updateDepartment,
  )
  .delete(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    departmentController.deleteDepartment,
  );

module.exports = router;
