import React, { createContext, useState, useContext, useEffect } from "react";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [usage, setUsage] = useState(null);

  const API_BASE_URL = "http://localhost:5000/api";

  // Clear error function
  const clearError = () => setError(null);

  // Check if user is authenticated on app load
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.data.user);
        setUsage(data.data.user.usage);
        setIsAuthenticated(true);
      } else {
        // Token is invalid
        localStorage.removeItem("token");
        setUser(null);
        setUsage(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error("Auth status check failed:", error);
      localStorage.removeItem("token");
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  // Login function
  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        setUser(data.data.user);
        setUsage(data.data.user.usage);
        setIsAuthenticated(true);
        setError(null);
        return { success: true, data };
      } else {
        setError(data.message || "Login failed");
        return { success: false, error: data.message };
      }
    } catch (error) {
      console.error("Login error:", error);
      setError("Network error. Please try again.");
      return { success: false, error: "Network error. Please try again." };
    } finally {
      setLoading(false);
    }
  };

  // Register function
  const register = async (name, email, password, passwordConfirm) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ name, email, password, passwordConfirm }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);
        setUser(data.data.user);
        setUsage(data.data.user.usage);
        setIsAuthenticated(true);
        setError(null);
        return { success: true, data };
      } else {
        setError(data.message || "Registration failed");
        return { success: false, error: data.message };
      }
    } catch (error) {
      console.error("Registration error:", error);
      setError("Network error. Please try again.");
      return { success: false, error: "Network error. Please try again." };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        // Call logout endpoint
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include",
        });
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // Clear local state regardless of API call success
      localStorage.removeItem("token");
      setUser(null);
      setUsage(null);
      setIsAuthenticated(false);
      setError(null);
    }
  };

  // Update usage information
  const updateUsage = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/auth/usage`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setUsage(data.data.usage);
      }
    } catch (error) {
      console.error("Usage update error:", error);
    }
  };

  // Upgrade to premium
  const upgradeToPremium = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("token");
      if (!token) {
        setError("You must be logged in to upgrade");
        return { success: false, error: "Not authenticated" };
      }

      const response = await fetch(`${API_BASE_URL}/auth/upgrade`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok) {
        setUser(data.data.user);
        setUsage(data.data.user.usage);
        setError(null);
        return { success: true, data };
      } else {
        setError(data.message || "Upgrade failed");
        return { success: false, error: data.message };
      }
    } catch (error) {
      console.error("Upgrade error:", error);
      setError("Network error. Please try again.");
      return { success: false, error: "Network error. Please try again." };
    } finally {
      setLoading(false);
    }
  };

  // Update analysis count (after successful analysis)
  const incrementAnalysisCount = () => {
    if (user) {
      setUser((prevUser) => ({
        ...prevUser,
        analysisCount: (prevUser.analysisCount || 0) + 1,
      }));
    }
  };

  // Check if user can analyze (within limits)
  const canAnalyze = () => {
    if (!user) return false;
    if (user.isPremium) return true;
    if (!usage) return false;

    return usage.remaining > 0;
  };

  // Update user data
  const updateUser = (userData) => {
    setUser(userData);
    if (userData.usage) {
      setUsage(userData.usage);
    }
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    error,
    usage,
    login,
    register,
    logout,
    clearError,
    incrementAnalysisCount,
    canAnalyze,
    checkAuthStatus,
    updateUsage,
    upgradeToPremium,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
