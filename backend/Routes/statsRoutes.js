const express = require("express");

const router = express.Router();

const dashboardStarts = require("../Controllers/dashboardStarts");

const auth = require("../middleware/auth");

router.route("/").get(dashboardStarts.Stats);

module.exports = router;
