import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { API_ENDPOINTS } from '../config/api';
import { useFetch } from '../fetch/useFetch';

export const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    const getCurrentUser = async () => {
      try {
        setError("");

        const response = await fetch(API_ENDPOINTS.ME, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          signal: controller.signal,
        });

        if (response.ok) {
          const result = await response.json();

          if (isMounted) {
            setUser(result.body.user);
          }
        } else if (response.status === 401) {
          if (isMounted) setUser(null);
        } else {
          throw new Error(`Authentication check failed: ${response.status}`);
        }
      } catch (err) {
        if (err.name !== "AbortError" && isMounted) {
          console.error("Auth check error:", err);
          setError(err.message);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsAuthenticating(false);
        }
      }
    };

    getCurrentUser();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticating, error, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const timetableContext = createContext();

export const usetimetable = () => useContext(timetableContext);

export const TimetableProvider = ({ children }) => {
  const {
    data: getTimetable,
    error: fetchError,
    isLoading: timetableLoading,
    refreshData,
  } = useFetch(API_ENDPOINTS.TIMETABLE, "timetable");

  const timeTable = Array.isArray(getTimetable) ? getTimetable : [];
  return (
    <timetableContext.Provider
      value={{ timeTable, fetchError, timetableLoading, refreshData }}
    >
      {children}
    </timetableContext.Provider>
  );
};
