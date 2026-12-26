import React from 'react';

import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from 'react-router';

import { ProtectedRoute } from '../component/AuthProvider';
import { Login } from '../pages/auth_page/login';
import { Register } from '../pages/auth_page/register';
import { CoursesPage } from '../pages/courses/CoursesPage';
import { CourseEnrolmentUpload } from '../pages/courses/uploadCourse';
import { UserDashboard } from '../pages/dashboard/UserDashboard';
import { DashboardLayout } from '../pages/dashboard_layout/DashboardLayout';
import {
  InvigilationRoster,
} from '../pages/invigilation_roster/InvigilaionRosterPage';
import { LecturersPage } from '../pages/lecturers/LecturersPage';
import { MasterTimeTable } from '../pages/master_timetable/MasterTimetable';
import TimetableDoc from '../pages/master_timetable/TimetableDoc';
import { History } from '../pages/nlp_commands/HistoryView';
import { NlpCommandInterface } from '../pages/nlp_commands/NlpCommandInterface';

export const AppRouter = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/admin" element={<Register />} />
        <Route path="/dashboard/" element={<DashboardLayout />}>
          <Route index element={<UserDashboard />} />
          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer", "lecturer"]} />}
          >
            <Route path="/dashboard/course_page" element={<CoursesPage />} />
          </Route>

          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer", "lecturer"]} />}
          >
            <Route
              path="/dashboard/invigilation_roster"
              element={<InvigilationRoster />}
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                allowedUser={["admin", "exam_officer", "lecturer"]}
              />
            }
          >
            <Route path="/dashboard/Lecturers" element={<LecturersPage />} />
          </Route>
          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer"]} />}
          >
            <Route
              path="/dashboard/courses/uploadCourse"
              element={<CourseEnrolmentUpload />}
            />
          </Route>

          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer"]} />}
          >
            <Route
              path="/dashboard/MasterTimeTable"
              element={<MasterTimeTable />}
            />
          </Route>
          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer"]} />}
          >
            <Route
              path="/dashboard/timetable/export"
              element={<TimetableDoc />}
            />
          </Route>

          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer"]} />}
          >
            <Route
              path="/dashboard/nlp_command_interface"
              element={<NlpCommandInterface />}
            />
          </Route>
          <Route
            element={<ProtectedRoute allowedUser={["admin", "exam_officer"]} />}
          >
            <Route
              path="/dashboard/nlp_command_interface/adjustment_history"
              element={<History />}
            />
          </Route>

          {/* <Route
            element={<ProtectedRoute allowedUser={["exam_officer", "admin"]} />}
          >
            <Route path="/generate-timetable" element={<GenerateTimetable />} />
          </Route> */}

          {/* Catch-all 404 redirect */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Route>
      </Routes>
    </Router>
  );
};
