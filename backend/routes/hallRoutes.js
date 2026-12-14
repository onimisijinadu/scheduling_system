const express = require("express");

const router = express.Router();

const hallController = require("../controllers/hallController");

const auth = require("../middleware/auth");

router
  .route("/")
  .get(auth.protect, hallController.getAllHalls)
  .post(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    hallController.createHalls,
  );

router
  .route("/:id")
  .get(auth.protect, hallController.getHallById)
  .put(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    hallController.updateHall,
  )
  .delete(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    hallController.deleteHall,
  );

module.exports = router;
