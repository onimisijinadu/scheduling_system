const express = require("express");
const authController = require("../controllers/authController");
const auth = require("../middleware/auth");
const router = express.Router();

router.route("/me").get(auth.protect, authController.getMe);

router.route("/login").post(authController.loginUser);
router.route("/register").post(authController.createUser);
router.route("/logout").post(authController.logOut);

module.exports = router;
