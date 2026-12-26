import {
  ArrowLeftSquare,
  CodeSquare,
  GraduationCap,
  LayoutDashboardIcon,
  Table,
  User2,
  UserSquare,
  XIcon,
} from 'lucide-react';
import {
  Link,
  useLocation,
} from 'react-router';

import { useAuth } from '../context/useContext';

const normalizeRole = (role) =>
  String(role || "")
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, "_");

const NavLinks = [
  {
    name: "Dashboard",
    path: "/dashboard/",
    icon: LayoutDashboardIcon,
    roles: ["admin", "exam_officer", "lecturer"],
  },
  {
    name: "Courses",
    path: "/dashboard/course_page",
    icon: GraduationCap,
    roles: ["admin", "exam_officer", "lecturer"],
  },
  {
    name: "My Schedule",
    path: "/dashboard/Lecturers",
    icon: User2,
    roles: ["lecturer", "admin", "exam_officer"],
  },
  {
    name: "Master Timetable",
    path: "/dashboard/MasterTimeTable",
    icon: Table,
    roles: ["admin", "exam_officer"],
  },
  {
    name: "Invigilation Roster",
    path: "/dashboard/invigilation_roster",
    icon: UserSquare,
    roles: ["admin", "exam_officer", "lecturer"],
  },
  {
    name: "NLP Commands",
    path: "/dashboard/nlp_command_interface",
    icon: CodeSquare,
    roles: ["admin", "exam_officer"],
  },
];

export const SideBar = ({ rel, isOpen, toggleSideBar, onLogout }) => {
  const location = useLocation();
  const { user } = useAuth();

  const userRole = normalizeRole(user?.role);

  const visibleLinks = NavLinks.filter((link) => {
    if (!link.roles || link.roles.length === 0) return true;
    if (!userRole) return false;
    return link.roles.includes(userRole);
  });

  const handleClick = () => {
    if (window.innerWidth < 1024) {
      toggleSideBar();
    }
  };

  return (
    <div
      ref={rel}
      className={`fixed lg:static flex flex-col justify-between items-center h-dvh transform transition-transform duration-300 z-10 w-[256px] bg-bg border-r border-r-[#BDC8D1] ${
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`}
    >
      <div className="gap-2 px-4 py-6 w-full">
        <div className="flex justify-between items-center w-full h-[64px] px-4 pb-8">
          <p className="text-accent font-sans text-2xl font-bold leading-8 tracking-tight">
            Exam Portal
          </p>
          <div
            className="flex items-center p-1 hover:bg-[#E5EEFF] cursor-pointer rounded-lg lg:hidden"
            onClick={toggleSideBar}
          >
            <XIcon className="w-5 h-5 text-accent" />
          </div>
        </div>
        <div className="w-full flex flex-col gap-1">
          {visibleLinks.map((link) => {
            const isActive = location.pathname === link.path;
            const Icon = link.icon;

            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={handleClick}
                className={`flex flex-row items-center gap-2 px-4 py-3 h-[44px] rounded-lg font-Inter text-sm leading-5 w-full ${
                  isActive
                    ? "bg-[#E5EEFF] text-[#00658D] font-medium"
                    : "text-[#3E4850] hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
      <div
        onClick={onLogout}
        className="flex flex-row items-center gap-2 w-full px-9 py-6 text-sm cursor-pointer text-[#3E4850]"
      >
        <ArrowLeftSquare className="w-5 h-5" /> Logout
      </div>
    </div>
  );
};
