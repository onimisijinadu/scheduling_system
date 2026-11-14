const pool = require("../config/database");
const asyncErrorHandler = require("../utils/asyncErrorHandler");

const bycrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookie = require("cookie-parser");
const customError = require("../utils/customError");

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_HOURS = 4; //4-hour lockout
const isProduction = process.env.NODE_ENV === "production";
// using cookie to keep users logged in for for 24 hrs

const cookie_Options = {
  httpOnly: true, //means cookie can not be access with javascript
  secure: isProduction, //only send cookies in profuction
  sameSite: isProduction ? "none" : "lax", //to prevent CFRF attacks
  maxAge: 24 * 60 * 60 * 1000, // 1 day (means cokie will expire in 1 day)
};

// function to sign user in using their id to create a sign in token
const generate_Token = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
};

exports.createUser = asyncErrorHandler(async (req, res, next) => {
  // 8;

  let user = req.body.user !== undefined ? req.body.user : req.body;

  if (!user || typeof user !== "object" || Object.keys(user).length === 0) {
    return next(new customError("No registration data provided", 400));
  }

  const {
    first_name,
    middle_name,
    last_name,
    title,
    email,
    password,
    role = "lecturer",
    department_id,
    lecturer_rank,
    invigilation_per_week = 3,
    lecturer_status = "Available",
  } = user;

  // Validate mandatory fields
  if (
    !first_name ||
    !last_name ||
    !title ||
    !email ||
    !password ||
    !department_id ||
    !lecturer_rank
  ) {
    return next(
      new customError(
        "Name, title, email, password, department, and academic rank are required",
        400,
      ),
    );
  }

  const cleanEmail = email.toLowerCase().trim();

  // 3. Check for existing user (properly awaited)
  const existUser = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = $1",
    [cleanEmail],
  );
  if (existUser.rows.length > 0) {
    return next(new customError("A user with this email already exists", 409));
  }

  if (existUser.rows.length > 0) {
    const error = customError("User already exist", 400);
    return next(error);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const hashedPassword = await bycrypt.hash(password, 10); // the 10 is the salt rounds, the amount of times the password is hashed..

    const userQuery = `
      INSERT INTO users (first_name, middle_name, last_name, title, email, password_harsh, role)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;
    const userValues = [
      first_name.trim(),
      middle_name ? middle_name.trim() : null,
      last_name.trim(),
      title.trim(),
      cleanEmail,
      hashedPassword,
      role,
    ];

    const result = await client.query(userQuery, userValues);

    const newUser = result.rows[0];

    // Insert into lecturers table
    const invigilationRoles = ["lecturer", "exam_officer", "admin"];

    let lecturerData = null;
    if (invigilationRoles.includes(role.toLowerCase())) {
      const lecturerQuery = `
        INSERT INTO lecturers (user_id, department_id, lecturer_rank, invigilation_per_week, lecturer_status)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id AS lecturer_id, department_id, lecturer_rank, invigilation_per_week, lecturer_status;
      `;

      const lecturerValues = [
        newUser.id,
        department_id,
        lecturer_rank,
        invigilation_per_week,
        lecturer_status,
      ];

      const lecturerResult = await client.query(lecturerQuery, lecturerValues);

      lecturerData = lecturerResult.rows[0];
    }

    await client.query("COMMIT");

    //Generate authentication token
    const token = generate_Token(newUser.id);
    if (typeof cookie_Options !== "undefined") {
      res.cookie("token", token, cookie_Options);
    }

    //Return single success response
    return res.status(201).json({
      status: "success",
      message: "Registration successful",
      token,
      data: {
        user: newUser,
        lecturer: lecturerData,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    return next(err);
  } finally {
    client.release();
  }
});

exports.loginUser = asyncErrorHandler(async (req, res, next) => {
  let userData = req.body?.user || req.user;

  if (
    !userData ||
    typeof userData !== "object" ||
    Object.keys(userData).length === 0
  ) {
    return next(new customError("No login data provided", 400));
  }

  const { email, password, role } = userData;

  if (!email || !password || !role) {
    return next(new customError("Email, password, and role are required", 400));
  }

  const cleanEmail = email.toLowerCase().trim();

  //Fetch user by email and role
  const userResult = await pool.query(
    `SELECT id, first_name, last_name, email, password_harsh, role, failed_attempts, lock_until 
     FROM users 
     WHERE LOWER(email) = $1 AND role = $2`,
    [cleanEmail, role.toLowerCase().trim()],
  );

  // check to prevent empty input
  if (userResult.rows.length === 0) {
    return next(
      new customError("Invalid email, password, or role combination", 401),
    );
  }

  const user = userResult.rows[0];

  //Check if the account is currently locked
  if (user.lock_until && new Date(user.lock_until) > new Date()) {
    const remainingMs = new Date(user.lock_until).getTime() - Date.now();
    const remainingHours = Math.ceil(remainingMs / (1000 * 60 * 60));
    const remainingMinutes = Math.ceil(remainingMs / (1000 * 60));

    const timeString =
      remainingHours > 1
        ? `${remainingHours} hours`
        : `${remainingMinutes} minutes`;

    return next(
      new customError(
        `Account temporarily locked due to excessive failed attempts. Please try again in ${timeString}.`,
        429,
      ),
    );
  }

  //Verify Password using bcrypt
  const isMatch = await bycrypt.compare(password, user.password_harsh);

  if (!isMatch) {
    const currentAttempts = (user.failed_attempts || 0) + 1;

    // Check if threshold reached
    if (currentAttempts >= MAX_FAILED_ATTEMPTS) {
      await pool.query(
        `UPDATE users 
         SET failed_attempts = $1, 
             lock_until = NOW() + ($2 || ' hours')::interval 
         WHERE id = $3`,
        [currentAttempts, LOCKOUT_HOURS, user.id],
      );

      return next(
        new customError(
          `Maximum login attempts exceeded. Your account has been locked for ${LOCKOUT_HOURS} hours.`,
          429,
        ),
      );
    }
    // Increment attempt counter
    await pool.query(`UPDATE users SET failed_attempts = $1 WHERE id = $2`, [
      currentAttempts,
      user.id,
    ]);

    const remainingAttempts = MAX_FAILED_ATTEMPTS - currentAttempts;
    return next(
      new customError(
        `Incorrect password. You have ${remainingAttempts} attempt(s) remaining before your account is locked.`,
        401,
      ),
    );
  }
  // Password verified: Reset failed counter and lock timestamp
  if (user.failed_attempts > 0 || user.lock_until !== null) {
    await pool.query(
      `UPDATE users SET failed_attempts = 0, lock_until = NULL WHERE id = $1`,
      [user.id],
    );
  }

  // Generate Auth Token and Return Response
  const token = generate_Token(user.id);

  if (typeof cookie_Options !== "undefined") {
    res.cookie("token", token, cookie_Options);
  }

  return res.status(200).json({
    status: "success",
    message: "Logged in successfully",
    token,
    data: {
      users: user,
    },
  });
});

exports.logOut = asyncErrorHandler(async (req, res, next) => {
  res.clearCookie("token", { ...cookie_Options, maxAge: 0, path: "/" });
  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
});

exports.getMe = asyncErrorHandler(async (req, res) => {
  res.status(200).json({
    status: "success",
    data: { user: req.user },
  });
});
