import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { getMe, login, setAuthToken } from "../api";
import type { AuthUser } from "../types";

const TOKEN_KEY = "limeira_auth_token";

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredToken() {
  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    return localStorage.getItem(TOKEN_KEY);
  }
  return null;
}

function writeStoredToken(token: string | null) {
  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const result = await getMe(token);
        if (active) setUser(result.user);
      } catch {
        writeStoredToken(null);
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await login(email, password);
    writeStoredToken(result.token);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const signOut = useCallback(() => {
    writeStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, signIn, signOut, sidebarOpen, setSidebarOpen }),
    [user, token, loading, signIn, signOut, sidebarOpen]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth fora do AuthProvider");
  return ctx;
}

export function useAuthToken() {
  return useAuth().token;
}
