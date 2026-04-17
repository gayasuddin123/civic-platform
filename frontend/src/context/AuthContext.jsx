import { createContext, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:5000/api";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!token);

  const api = useMemo(() => axios.create({ baseURL: API_URL }), []);

  useEffect(() => {
    let ignore = false;

    async function loadMe() {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const r = await api.get("/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!ignore) setUser(r.data.user);
      } catch (e) {
        localStorage.removeItem("token");
        if (!ignore) setUser(null);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadMe();
    return () => {
      ignore = true;
    };
  }, [token, api]);

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const login = async (email, password) => {
    const r = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", r.data.token);
    setToken(r.data.token);
    setUser(r.data.user);
  };

  const register = async (email, password) => {
    const r = await api.post("/auth/register", { email, password });
    localStorage.setItem("token", r.data.token);
    setToken(r.data.token);
    setUser(r.data.user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, authHeaders, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}