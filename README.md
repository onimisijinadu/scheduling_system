# University Exam Scheduling and Invigilation System

A full-stack final-year project for creating, validating, viewing, and adjusting university examination timetables. The system manages courses, departments, examination halls, lecturers, and invigilation duties, and uses Google Gemini to translate natural-language instructions into validated timetable changes.

**Repository:** [onimisijinadu/scheduling_system](https://github.com/onimisijinadu/scheduling_system)

## Table of Contents

- [Features](#features)
- [Technologies](#technologies)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Scheduling Constraints](#scheduling-constraints)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [User Roles](#user-roles)
- [Natural-Language Commands](#natural-language-commands)
- [Excel Course Upload](#excel-course-upload)
- [API Overview](#api-overview)
- [Database Requirements](#database-requirements)
- [Scripts](#scripts)
- [Testing and Quality Checks](#testing-and-quality-checks)
- [Deployment](#deployment)
- [Author](#author)
- [License](#license)

## Features

- Secure authentication with role-based access control
- Course, department, hall, and lecturer management
- Excel course enrolment imports
- Automatic examination timetable generation
- Hall splitting when a course has more students than one hall can accommodate
- Automatic lead and general invigilator assignment
- Fair distribution of invigilation duties
- Hard-constraint timetable validation
- Master timetable display and printable timetable document
- Lecturer-specific invigilation roster
- Dashboard statistics and upcoming examination sessions
- Dashboard history of recent timetable and invigilation adjustments
- Natural-language timetable adjustments powered by Google Gemini
- Printable, paginated master timetable document
- Protected administrator and exam-officer operations
- Persistent PostgreSQL storage

## Technologies

### Frontend

- React 19
- React Router 7
- Vite 8
- Tailwind CSS 4
- Lucide React
- React Toastify
- Motion

### Backend

- Node.js
- Express 5
- PostgreSQL with `pg`
- JWT authentication
- bcrypt password hashing
- Cookie-based session delivery
- Multer and XLSX file processing
- Google Gemini SDK (`@google/genai`)

## System Architecture

```text
React/Vite Frontend
        |
        | HTTP/JSON and HTTP-only cookies
        v
Express REST API
        |
        +--> Authentication and role middleware
        +--> Scheduling algorithms
        +--> Timetable constraint validation
        +--> Excel course import
        +--> Google Gemini NLP parser
        |
        v
PostgreSQL Database
```

The frontend sends requests to API endpoints under `/api/v1`. The backend authenticates users through JWTs stored in cookies, applies role restrictions, performs scheduling and validation, and persists generated schedules and invigilation assignments in PostgreSQL.

## Project Structure

```text
scheduling_system/
├── backend/
│   ├── algorithm/
│   │   ├── generate_exam_timetable.js  # Exam scheduling and hall allocation
│   │   └── scheduleLecturers.js        # Lecturer and invigilator allocation
│   ├── config/
│   │   └── database.js                  # PostgreSQL connection pool
│   ├── controllers/
│   │   ├── adjustmentLogController.js  # Recent timetable adjustment history
│   │   ├── authController.js            # Registration, login, logout, and current user
│   │   ├── courseUploadController.js    # Excel course enrolment import
│   │   ├── coursesController.js         # Course operations
│   │   ├── dashboardStarts.js           # Dashboard statistics
│   │   ├── departmentsController.js     # Department operations
│   │   ├── errorController.js           # Centralized application error handling
│   │   ├── examTimetableController.js   # Timetable generation and retrieval
│   │   ├── hallController.js            # Examination hall operations
│   │   ├── invigilationController.js    # Invigilation roster operations
│   │   ├── lecturersController.js       # Lecturer operations
│   │   └── nlpController.js             # Gemini command parsing and execution
│   ├── middleware/
│   │   └── auth.js                      # JWT protection and role restrictions
│   ├── routes/
│   │   ├── adjustmentLogRoutes.js
│   │   ├── authRoutes.js
│   │   ├── courseUploadRoutes.js
│   │   ├── coursesRoutes.js
│   │   ├── departmentRoutes.js
│   │   ├── generateTimeTableRoute.js
│   │   ├── hallRoutes.js
│   │   ├── invigilationRoute.js
│   │   ├── lecturerRoutes.js
│   │   ├── nlpRoutes.js
│   │   └── statsRoutes.js
│   ├── utils/
│   │   ├── algorithmAdjustments.js      # Adjustment log persistence helper
│   │   ├── asyncErrorHandler.js
│   │   ├── customError.js
│   │   └── validateTimetable.js         # Timetable constraint audit
│   ├── app.js                           # Express application configuration
│   ├── server.js                        # Server entry point
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── component/                   # Shared UI components
│   │   ├── config/                      # API configuration
│   │   ├── context/                     # Authentication and timetable state
│   │   ├── fetch/                       # API request helpers
│   │   ├── pages/
│   │   │   ├── auth_page/
│   │   │   ├── courses/
│   │   │   ├── dashboard/
│   │   │   │   └── component/          # Dashboard cards and recent adjustments
│   │   │   ├── invigilation_roster/
│   │   │   ├── lecturers/
│   │   │   ├── master_timetable/
│   │   │   └── nlp_commands/
│   │   ├── routes/                      # React route definitions
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── PrintTimetable.css           # Print and paginated timetable styles
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json
├── .gitignore
└── README.md
```

## Scheduling Constraints

The scheduling engine prioritizes courses and applies the following constraints:

- General courses (`GST`, `GNS`, and `ENT`) are handled separately from departmental courses.
- The university's day schedule starts from the selected start date and excludes Sunday.
- A maximum of two examinations is assigned to a department/level cohort per day.
- Cohorts receive at least a 120-minute break between same-day examinations.
- Hall bookings may not overlap.
- Students are allocated across one or more halls without exceeding individual hall capacity.
- All enrolled students must receive a seat assignment.
- General courses avoid clashes with departmental courses at the same level.
- Each course may have lead lecturers and an allocated pool of general invigilators.
- Invigilator assignments prevent simultaneous venue clashes.
- Invigilation is distributed using lecturer duty counts, with department preference used as a tie-breaker.
- A minimum of two invigilators is assigned to each hall allocation, with one additional invigilator for each 50 students above 100.

Available examination sessions are:

```text
08:30 AM - 11:30 AM
09:30 AM - 12:30 PM
10:30 AM - 01:30 PM
11:30 AM - 02:30 PM
02:30 PM - 05:30 PM
```

## Prerequisites

- Node.js 20.19+ or 22+
- npm
- PostgreSQL 13 or later
- A Google Gemini API key
- Git

## Installation and Setup

1. Clone the repository:

```bash
git clone https://github.com/onimisijinadu/scheduling_system.git
cd scheduling_system
```

2. Install backend dependencies:

```bash
cd backend
npm install
```

3. Install frontend dependencies:

```bash
cd ../frontend
npm install
```

4. Create the PostgreSQL database and configure its tables.

> This repository contains the application code but does not include a database migration or SQL seed file. Create the required PostgreSQL tables before using the application. The application queries tables including `users`, `lecturers`, `departments`, `courses`, `course_lecturers`, `halls`, `exam_schedules`, and `invigilation_assignments`.

## Environment Variables

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=scheduling_system
DB_USER=postgres
DB_PASSWORD=your_database_password

JWT_SECRET=your_long_random_jwt_secret
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Create `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Never commit real credentials or `.env` files.

## Running the Application

Start the backend from the `backend` directory:

```bash
npm run dev
```

The API will normally run at `http://localhost:5000`.

Start the frontend in a second terminal from the `frontend` directory:

```bash
npm run dev
```

Open the Vite URL displayed in the terminal, commonly `http://localhost:5173`.

## User Roles

| Role | Typical access |
| --- | --- |
| `admin` | Full administrative access to courses, departments, halls, lecturers, timetable generation, and adjustment tools |
| `exam_officer` | Timetable and academic-data management with schedule generation and adjustment tools |
| `lecturer` | Dashboard, lecturer roster, profile, and permitted timetable/NLP views |

Routes and API operations enforce role restrictions independently.

## Natural-Language Commands

The NLP command interface accepts timetable instructions and uses Gemini to return structured actions. The command is then checked against the timetable constraints before database changes are committed.

Examples:

```text
Swap CSC301 and CSC401
Move CSC301 to 2026-12-17 afternoon
Move CSC301 to Twin Theatre
Replace lecturer 4 with lecturer 7 on CSC301
```

Supported actions include:

- Swapping two course schedules
- Rescheduling an examination
- Changing an examination hall
- Replacing an invigilator

Successful and validated NLP changes are saved to the `algorithm_adjustments` table and displayed in the dashboard's recent-adjustment view. Each command requires an authenticated `admin` or `exam_officer` user and a valid Gemini API key.

## Excel Course Upload

Upload `.xlsx` or `.xls` files using the Course Enrolment Upload page. The importer:

- Searches for `Course`/`Course Code` and `No of Students`/`Students`/`Enrolment` columns
- Accepts multiple rows for the same course and combines their enrolment counts
- Normalizes course codes
- Detects First or Second semester from request data or the file name/content
- Infers course level from course codes where possible
- Updates existing courses or creates missing courses
- Limits uploaded files to 5 MB

Example workbook columns:

| Course | Course Title | No of Students |
| --- | --- | --- |
| CSC301 | Data Structures | 180 |
| GST202 | Entrepreneurship | 240 |

## API Overview

All API routes use the `/api/v1` prefix.

| Area | Base route | Purpose |
| --- | --- | --- |
| Authentication | `/auth` | Register, login, logout, and retrieve the current user |
| Courses | `/courses` | Create, read, update, and delete courses |
| Course upload | `/course-upload` | Import `.xlsx` or `.xls` enrolment data |
| Departments | `/departments` | Manage academic departments |
| Halls | `/halls` | Manage examination halls and availability |
| Lecturers | `/lecturers` | Manage lecturers and course assignments |
| Dashboard | `/dashboardStats` | Retrieve dashboard totals |
| Timetables | `/exam_timetable` | Retrieve or generate examination schedules |
| Invigilation | `/invigilation_roster` | Retrieve complete or lecturer-specific rosters |
| NLP commands | `/nlp-command` | Execute natural-language timetable adjustments |
| Adjustment history | `/algorithm-adjustments` | Retrieve recent timetable and invigilation adjustments |

Most operations require authentication. Schedule generation, course management, uploads, and NLP changes are restricted to `admin` and `exam_officer` roles.

## Database Requirements

The PostgreSQL database must provide the fields and relationships required by the controllers and scheduling algorithms. The main entities are:

- Users and authentication state
- Lecturers and department relationships
- Departments
- Courses and course lecturers
- Halls and hall status/capacity
- Examination schedules
- Invigilation assignments
- Algorithm and NLP adjustment history (`algorithm_adjustments`)

Create the database with:

```sql
CREATE DATABASE scheduling_system;
```

This repository currently does not include table migrations or seed data. Add SQL migrations before public deployment or add a schema setup script for reproducible installation.

## Scripts

### Backend

```bash
npm start       # Run server.js with Node.js
npm run dev     # Run with nodemon
```

### Frontend

```bash
npm run dev     # Start Vite development server
npm run build   # Build production assets
npm run lint    # Run ESLint
npm run preview # Preview the production build locally
```

## Testing and Quality Checks

The repository does not currently include an automated test suite. Recommended checks are:

```bash
# Frontend
cd frontend
npm run lint
npm run build

# Backend
cd backend
npm start
```

For timetable changes, verify generated results using the constraint audit output and the master timetable page.

## Deployment

The frontend includes a `vercel.json` configuration and can be deployed on Vercel or another Vite-compatible platform. The backend can be deployed on a Node.js hosting service that provides PostgreSQL connectivity.

Before production deployment:

1. Set `NODE_ENV=production`.
2. Set `FRONTEND_URL` to the exact deployed frontend origin.
3. Set `VITE_API_BASE_URL` to the deployed backend `/api/v1` URL.
4. Configure PostgreSQL environment variables.
5. Add a strong random `JWT_SECRET`.
6. Configure a valid `GEMINI_API_KEY`.
7. Build and deploy the frontend with `npm run build`.
8. Start the backend with `npm start`.

## Author

**Jinadu Abdulkareem**
GitHub: [@onimisijinadu](https://github.com/onimisijinadu)

## License

No license has been declared for this project. Add a license file if the project is to be reused, distributed, or published openly.
