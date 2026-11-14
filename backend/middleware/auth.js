const pool = require("../config/database");
const jwt = require("jsonwebtoken");
const asyncErrorHandler = require("../utils/asyncErrorHandler");
const customError = require("../utils/customError");

exports.protect = asyncErrorHandler(async (req, res, next) => {
  let token = req.cookies.token;

  // Optional fallback: also support Bearer token in Authorization header
  if (!token && req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(new customError("User not logged in", 401));
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (!decoded) {
    return next(new customError("Invalid token", 401));
  }

  const userResult = await pool.query(
    `SELECT id, first_name, middle_name, last_name, role FROM users WHERE id=$1`,
    [decoded.id],
  );

  if (userResult.rows.length === 0) {
    return next(
      new customError(
        "The user belonging to this token no longer exists.",
        401,
      ),
    );
  }

  req.user = userResult.rows[0];

  next();
});

// restrict user acces to pages..

exports.restrictedTo = (...roles) => {
  return (req, res, next) => {
    const allowedUser = roles.map((r) => r.toLowerCase());

    const userRole = req.user?.role?.toLowerCase();

    if (!userRole || !allowedUser.includes(userRole)) {
      return next(new customError("Access denied...", 401));
    }
    next();
  };
};
