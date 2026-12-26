import { useState } from 'react';

import { CoursesTable } from './components/CoursesTable';
import { DepartmentsTable } from './components/DepartmentTable';
import { HallsTable } from './components/HallsTable';
import { LecturersTable } from './components/LecturersTable';
import {useAuth} from '../../context/useContext';

export const CoursesPage = () => {
  const {user} = useAuth();

  const [selectedButton, setSelectedButton] = useState("lecturers");

  const isPrivileged = user?.role === "exam_officer" || user?.role === "admin";




  return (
    <div>
      <div className="flex border-b border-b-border w-full ">
                <button
          onClick={() => setSelectedButton("lecturers")}
          className={`${selectedButton === "lecturers" ? "text-accent border-b-3 border-b-accent" : "text-text "} px-2 pb-3 font-semibold font-sans text-base leading-6 cursor-pointer outline-none`}
        >
          Lecturers & Invigilators
        </button>
        {isPrivileged && (
          <>
          <button
          onClick={() => setSelectedButton("department")}
          className={`${selectedButton === "department" ? "text-accent border-b-3 border-b-accent" : "text-text "} px-2 pb-3 font-semibold font-sans text-base leading-6 cursor-pointer outline-none`}
        >
          Departments
        </button>
        <button
          onClick={() => setSelectedButton("courses")}
          className={`${selectedButton === "courses" ? "text-accent border-b-3 border-b-accent" : "text-text "} px-2 pb-3 font-semibold font-sans text-base leading-6 cursor-pointer outline-none`}
        >
          Courses
        </button>
        <button
          onClick={() => setSelectedButton("halls")}
          className={`${selectedButton === "halls" ? "text-accent border-b-3 border-b-accent" : "text-text "} px-2 pb-3 font-semibold font-sans text-base leading-6 cursor-pointer outline-none`}
        >
          Halls & Venues
        </button>
        </>
        )}
      </div>
      <div className="mt-6 w-full overflow-hidden">
        {selectedButton === "lecturers" && <LecturersTable />}
        {(selectedButton === "department" && isPrivileged) && <DepartmentsTable />}
        {(selectedButton === "courses" && isPrivileged) && <CoursesTable />}
        {(selectedButton === "halls" && isPrivileged) && <HallsTable />}
      </div>
    </div>
  );
};
