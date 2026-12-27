import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refreshUser = useCallback(async () => {
    try {
      const { user: currentUser } = await api("/auth/me");
      setUser(currentUser);
      setAuthError("");
      return currentUser;
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        setAuthError("");
        return null;
      }
      setAuthError(error.message);
      throw error;
    }
  }, []);

  useEffect(() => {
    refreshUser().catch((error) => setAuthError(error.message)).finally(() => setLoading(false));
  }, [refreshUser]);

  const value = useMemo(() => ({
    user,
    setUser,
    loading,
    authError,
    refreshUser,
    async logout() {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      setAuthError("");
    }
  }), [user, loading, authError, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
