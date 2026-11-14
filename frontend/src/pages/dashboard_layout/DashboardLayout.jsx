import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Outlet,
  useNavigate,
} from 'react-router';
import { toast } from 'react-toastify';

import { SideBar } from '../../component/SideBar';
import { TopBar } from '../../component/TopBar';
import { API_ENDPOINTS } from '../../config/api';
import { useAuth } from '../../context/useContext';
import { PostRequest } from '../../fetch/postRequest';

export const DashboardLayout = () => {
  const { setUser } = useAuth();

  const { postData: logout, isLoading: logingOut } = PostRequest(
    API_ENDPOINTS.LOGOUT,
  );

  const sideNavRef = useRef(null);
  const navigate = useNavigate();

  const [sidebarToggle, setSideBarToggle] = useState(false);

  const handleClick = () => {
    setSideBarToggle((prev) => !prev);
  };

  const handleLogOut = async () => {
    try {
      // 1. Call backend to clear the server-side HTTP-only cookie
      await logout("user", {});

      // 2. Clear any locally persisted user state/tokens
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      sessionStorage.clear();
      setUser(null);

      // 3. Notify the user
      toast.success("Logged out successfully");

      // 4. Redirect to login page
      navigate("/login", { replace: true });
    } catch (err) {
      // Even if the network call fails, wipe client-side storage and redirect for safety
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      sessionStorage.clear();

      toast.error(err.message || "Logout failed, returning to login screen.");
      navigate("/login", { replace: true });
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sideNavRef.current && !sideNavRef.current.contains(event.target)) {
        setSideBarToggle(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  return (
    <div className="flex h-screen max-w-screen overflow-y-auto relative">
      <SideBar
        rel={sideNavRef}
        toggleSideBar={handleClick}
        isOpen={sidebarToggle}
        onLogout={handleLogOut}
      />
      <div className="flex flex-1 flex-col">
        <TopBar toggleSideBar={handleClick} isOpen={sidebarToggle} />
        <main className="flex-1 overflow-y-auto p-6 sm:mb-0 bg-[#E5EEFF]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
