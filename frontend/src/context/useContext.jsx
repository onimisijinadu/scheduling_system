import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { API_ENDPOINTS } from '../config/api';
import { useFetch } from '../fetch/useFetch';

export const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

const getValidToken = () => {
  const token = localStorage.getItem("token");
  if (!token || token === "undefined" || token === "null") {
    return null;
  }
  return token;
};

const AUTH_ROUTES = ["/login", "/register"];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [error, setError] = useState("");

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setError("");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const savedToken = getValidToken();
    const isAuthPage = AUTH_ROUTES.includes(window.location.pathname);

    // Skip /auth/me when on login/register or when no token is stored
    if (!savedToken || isAuthPage) {
      localStorage.removeItem("user");
      setUser(null);
      setIsAuthenticating(false);
      return () => controller.abort();
    }

    const getCurrentUser = async () => {
      setIsAuthenticating(true);
      setError("");

      try {
        const response = await fetch(API_ENDPOINTS.ME, {
          method: "GET",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${savedToken}`,
          },
          credentials: "include",
          signal: controller.signal,
        });

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
          return;
        }

        if (!response.ok) {
          setUser(null);
          return;
        }

        const text = await response.text();
        const result = text ? JSON.parse(text) : null;
        const currentUser =
          result?.data?.user ?? result?.body?.user ?? result?.user ?? null;

        setUser(currentUser);
        if (currentUser) {
          localStorage.setItem("user", JSON.stringify(currentUser));
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to authenticate user");
        setUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setIsAuthenticating(false);
        }
      }
    };

    getCurrentUser();

    return () => controller.abort();
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticating, error, setUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const TimetableContext = createContext(null);

export const useTimetable = () => useContext(TimetableContext);
// Keep alias if existing components call usetimetable()
export const usetimetable = useTimetable;

export const TimetableProvider = ({ children }) => {
  const { user, isAuthenticating } = useAuth();

  const isAuthPage = AUTH_ROUTES.includes(window.location.pathname);
  const shouldFetchTimetable =
    !isAuthenticating && Boolean(user) && !isAuthPage;

  const {
    data: getTimetable,
    error: fetchError,
    isLoading: timetableLoading,
    refetchData,
    refreshData,
  } = useFetch(
    shouldFetchTimetable ? API_ENDPOINTS.TIMETABLE : null,
    "timetable",
  );

  const timeTable = Array.isArray(getTimetable)
    ? getTimetable
    : Array.isArray(getTimetable?.schedules)
      ? getTimetable.schedules
      : [];

  return (
    <TimetableContext.Provider
      value={{
        timeTable,
        fetchError: shouldFetchTimetable ? fetchError : null,
        timetableLoading:
          isAuthenticating || (shouldFetchTimetable && timetableLoading),
        refreshData: refreshData || refetchData,
        refetchData: refetchData || refreshData,
      }}
    >
      {children}
    </TimetableContext.Provider>
  );
};
