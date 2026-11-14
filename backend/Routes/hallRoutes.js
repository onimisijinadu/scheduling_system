const express = require("express");

const router = express.Router();

const hallController = require("../Controllers/hallController");

const auth = require("../middleware/auth");

router
  .route("/")
  .get(auth.protect, hallController.getAllHalls)
  .post(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    hallController.createHalls,
  );

router
  .route("/:id")
  .get(auth.protect, hallController.getHallById)
  .put(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    hallController.updateHall,
  )
  .delete(
    auth.protect,
    auth.restrictedTo("Admin", "Faculty Exam Officer"),
    hallController.deleteHall,
  );

module.exports = router;
