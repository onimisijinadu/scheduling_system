const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const courserRoutes = require("./routes/coursesRoutes");

const authRoutes = require("./routes/authRoutes");
const globalErrorHandler = require("./controllers/errorController");
const hallRoutes = require("./routes/hallRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const lecturerRoutes = require("./routes/lecturerRoutes");
const statsRoutes = require("./routes/statsRoutes");
const customError = require("./utils/customError");
const generateTimeTableRoute = require("./routes/generateTimeTableRoute");
const invigilationRoute = require("./routes/invigilationRoute");
const nlpRoute = require("./routes/nlpRoutes");
const courseUploadRoutes = require("./routes/courseUploadRoutes");
const adjustmentLogRoutes = require("./routes/adjustmentLogRoutes");
const app = express();

const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/courses", courserRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/halls", hallRoutes);
app.use("/api/v1/departments", departmentRoutes);
app.use("/api/v1/lecturers", lecturerRoutes);
app.use("/api/v1/dashboardStats", statsRoutes);
app.use("/api/v1/exam_timetable", generateTimeTableRoute);
app.use("/api/v1/invigilation_roster", invigilationRoute);
app.use("/api/v1/nlp-command", nlpRoute);
app.use("/api/v1/course-upload", courseUploadRoutes);
app.use("/api/v1/algorithm-adjustments", adjustmentLogRoutes);

// Node engine v5 replaces "*" with "{*path} "
app.all("{*path}", (req, res, next) => {
  const err = new customError("Page not found", 404);
  next(err);
});

app.use(globalErrorHandler);

module.exports = app;
