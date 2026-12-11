import { Navigate, Outlet } from "react-router";
import { toast } from "react-toastify";

import { useAuth } from "../context/useContext";

export const ProtectedRoute = ({ allowedUser }) => {
  const { user, setUser, isAuthenticating, error } = useAuth();

  if (isAuthenticating) {
    return (
      <div className="flex justify-center itmes-center">
        <span className="w-20 h-20 rounded-full animate-spin border-4 border-slate-300 bg-accent"></span>
      </div>
    );
  }

  if (!user) {
    toast.error("Not logged in! Please login to continue.");
    return <Navigate to="/login" replace />;
  }

  if (allowedUser && allowedUser.length > 0) {
    const allowedRoles = allowedUser.map((role) => role.toLowerCase());
    const currentUserRole = user.role?.toLowerCase();

    if (!currentUserRole) {
      console.log(currentUserRole);
    }
    if (!currentUserRole || !allowedRoles.includes(currentUserRole)) {
      toast.error("Access Denied!");
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
};
