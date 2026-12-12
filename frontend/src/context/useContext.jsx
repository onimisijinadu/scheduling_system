import { createContext, useContext, useEffect, useState } from "react";

import { API_ENDPOINTS } from "../config/api";
import { useFetch } from "../fetch/useFetch";

export const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [error, setError] = useState("");

  const controller = new AbortController();

  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const response = await fetch(
          API_ENDPOINTS.ME,
          {
            method: "GET",
            headers: {
              "content-type": `application/json`,
            },
            credentials: "include",
          },
          { signal: controller.signal },
        );

        if (response.ok) {
          const result = await response.json();
          setUser(result.body.user);

          console.log(user);
        } else {
          setUser(null);
        }
      } catch (error) {
        if (error.name === "AbortError") {
          setError(error.message);
          setUser(null);
        }
      } finally {
        setIsAuthenticating(false);
      }
    };

    getCurrentUser();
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
