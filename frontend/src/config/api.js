// Vite uses import.meta.env, CRA uses process.env
const BASEURL =
  import.meta.env?.VITE_API_BASE_URL ||
  process.env?.REACT_BASE_URL ||
  "http://localhost:5000/api/v1";

export const API_ENDPOINTS = {
  COURSES: `${BASEURL}/courses`,
  DEPARTMENTS: `${BASEURL}/departments`,
  USERS: `${BASEURL}/users`,
  HALLS: `${BASEURL}/halls`,
  LECTURERS: `${BASEURL}/lecturers`,
  DASHBOARDSTATS: `${BASEURL}/dashboardStats`,
  LOGIN: `${BASEURL}/auth/login`,
  LOGOUT: `${BASEURL}/auth/logout`,
  REGISTER: `${BASEURL}/auth/register`,
  TIMETABLE: `${BASEURL}/exam_timetable`,
  GENERATE_TIMETABLE: `${BASEURL}/exam_timetable/generate`,
  INVIGILATION_ROOSTER: `${BASEURL}/invigilation_roster`,
  ME: `${BASEURL}/auth/me`,
  NLP_COMMAND: `${BASEURL}/nlp-command`,
  COURSES_UPLOAD: `${BASEURL}/course-upload`,
  RECENT_ADJUSTMENT: `${BASEURL}/algorithm-adjustments?limit=20`,
};

export default BASEURL;
