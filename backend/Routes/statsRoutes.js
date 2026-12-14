const express = require("express");

const router = express.Router();

const dashboardStarts = require("../controllers/dashboardStarts");

const auth = require("../middleware/auth");

router.route("/").get(dashboardStarts.Stats);

module.exports = router;
