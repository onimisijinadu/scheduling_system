const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const invigilationController = require("../controllers/invigilationController");

router.get("/my-roster", auth.protect, invigilationController.getRosterById);

router
  .route("/")
  .get(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    invigilationController.getInvigilationRoster,
  );

module.exports = router;
