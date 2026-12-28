import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null); // { type, message }

  async function refreshUser() {
    try {
      const data = await apiRequest("/api/auth/me");
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  function showFlash(message, type = "info") {
    setFlash({ message, type });
  }

  function clearFlash() {
    setFlash(null);
  }

  async function logout() {
    await apiRequest("/api/auth/logout", { method: "POST" });
    setUser(null);
    showFlash("You have been signed out.", "info");
  }

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, refreshUser, logout, flash, showFlash, clearFlash }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
