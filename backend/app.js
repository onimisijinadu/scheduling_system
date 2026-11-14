const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const courserRoutes = require("./Routes/coursesRoutes");

const authRoutes = require("./Routes/authRoutes");
const globalErrorHandler = require("./Controllers/errorController");
const hallRoutes = require("./Routes/hallRoutes");
const departmentRoutes = require("./Routes/departmentRoutes");
const lecturerRoutes = require("./Routes/lecturerRoutes");
const statsRoutes = require("./Routes/statsRoutes");
const customError = require("./utils/customError");

const app = express();

const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "DELETE"],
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

// Node engine v5 replaces "*" with "{*path} "
app.all("{*path}", (req, res, next) => {
  const err = new customError("Page not found", 404);
  next(err);
});

app.use(globalErrorHandler);

module.exports = app;
