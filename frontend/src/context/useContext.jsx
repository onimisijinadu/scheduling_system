import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import { API_ENDPOINTS } from '../config/api';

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
          const result = response.json();
          setUser(result.body.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        setError(error);
        setUser(null);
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
