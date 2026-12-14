const express = require("express");
const multer = require("multer");
const router = express.Router();

const auth = require("../middleware/auth");
const courseUploadController = require("../controllers/courseUploadController");

// Store uploaded file in memory (no temp files left on disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    if (
      allowed.includes(file.mimetype) ||
      /\.(xlsx|xls)$/i.test(file.originalname)
    ) {
      return cb(null, true);
    }
    cb(new Error("Only .xlsx or .xls Excel files are allowed"), false);
  },
});

router
  .route("/")
  .post(
    auth.protect,
    auth.restrictedTo("admin", "exam_officer"),
    upload.single("file"),
    courseUploadController.uploadCoursesFromExcel,
  );

module.exports = router;
