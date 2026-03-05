import { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as authService from "../services/auth.service";

const AuthContext = createContext(null);

const STORAGE_KEY = "stock_saas_auth";

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (auth?.user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: auth.user }));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [auth]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const envelope = await authService.me();
        setAuth({ user: envelope.data.user });
      } catch {
        setAuth(null);
      } finally {
        setInitializing(false);
      }
    };

    bootstrap();
  }, []);

  const login = async (payload) => {
    const envelope = await authService.login(payload);
    setAuth({ user: envelope.data.user });
    return envelope;
  };

  const refreshUser = async () => {
    const envelope = await authService.me();
    setAuth({ user: envelope.data.user });
    return envelope.data.user;
  };

  const registerBusiness = async (payload) => {
    const envelope = await authService.register(payload);
    setAuth({ user: envelope.data.user });
    return envelope;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setAuth(null);
    }
  };

  const value = useMemo(
    () => ({
      auth,
      user: auth?.user || null,
      isAuthenticated: Boolean(auth?.user),
      initializing,
      login,
      registerBusiness,
      logout,
      refreshUser,
    }),
    [auth, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
