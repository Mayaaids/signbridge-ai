import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('sb_token') || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Set API base URL dynamically
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

  // Configure global axios authorization header
  useEffect(() => {
    if (token) {
      localStorage.setItem('sb_token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      localStorage.removeItem('sb_token');
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Fetch current user details on load/token change
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        // Mock guest login by default for immediate preview
        setUser({ id: 'guest_user', email: 'guest@signbridge.ai', name: 'Guest User', is_guest: true });
        setLoading(false);
        return;
      }
      
      try {
        const res = await axios.get(`${API_URL}/auth/me`);
        setUser(res.data);
      } catch (err) {
        console.error('Failed to fetch user profiles, clearing invalid token:', err);
        setToken(null);
        setUser({ id: 'guest_user', email: 'guest@signbridge.ai', name: 'Guest User', is_guest: true });
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  // Mock Email/Password signup
  const signup = async (email, password, name) => {
    setError(null);
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/auth/signup-mock`, { email, password, name });
      setToken(res.data.access_token);
      setUser(res.data.user);
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Signup failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Mock Email/Password login
  const login = async (email, password) => {
    setError(null);
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/auth/login-mock`, { email, password });
      setToken(res.data.access_token);
      setUser(res.data.user);
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Google OAuth Login
  const loginWithGoogle = async (idToken, email, name, photoUrl) => {
    setError(null);
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/auth/google`, {
        id_token: idToken || 'google_mock_token_' + Math.random().toString(36).substr(2, 9),
        email,
        name,
        photo_url: photoUrl
      });
      setToken(res.data.access_token);
      setUser(res.data.user);
      return true;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Google Login failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = () => {
    setToken(null);
    setUser({ id: 'guest_user', email: 'guest@signbridge.ai', name: 'Guest User', is_guest: true });
  };

  const val = {
    user,
    token,
    loading,
    error,
    login,
    signup,
    loginWithGoogle,
    logout,
    apiUrl: API_URL
  };

  return <AuthContext.Provider value={val}>{children}</AuthContext.Provider>;
};
