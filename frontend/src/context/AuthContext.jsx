import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getToken,
  getUser,
  setToken,
  setUser,
  clearAll,
} from "../utils/storage";

import {
  loginUser,
  registerUser,
  requestLoginOtp as requestLoginOtpApi,
  verifyLoginOtp as verifyLoginOtpApi,
} from "../services/auth.service";
import { getDashboardPath } from "../utils/roles";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();

  const [user, setUserState] = useState(getUser());
  const [token, setTokenState] = useState(getToken());
  const [loading, setLoading] = useState(false);

  const login = async (credentials) => {
    setLoading(true);
    try {
      const res = await loginUser(credentials);
      const { token, user } = res.data || {};

      setToken(token);
      setUser(user);

      setTokenState(token);
      setUserState(user);

      navigate(getDashboardPath(user.role));
      return user;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const requestLoginOtp = async (payload) => {
    setLoading(true);
    try {
      const res = await requestLoginOtpApi(payload);
      return res.data;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyLoginOtp = async (payload) => {
    setLoading(true);
    try {
      const res = await verifyLoginOtpApi(payload);
      const { token, user } = res.data || {};

      setToken(token);
      setUser(user);
      setTokenState(token);
      setUserState(user);

      navigate(getDashboardPath(user.role));
      return user;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (formData) => {
    setLoading(true);
    try {
      const res = await registerUser(formData);
      const { token, user } = res.data || {};

      if (token && user) {
        setToken(token);
        setUser(user);
        setTokenState(token);
        setUserState(user);
        navigate(getDashboardPath(user.role));
      }

      return res.data;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };


  const logout = () => {
    clearAll();
    setTokenState(null);
    setUserState(null);
    navigate("/login");
  };

  const updateUser = (updated) => {
    const merged = { ...user, ...updated };
    setUser(merged);
    setUserState(merged);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,

        login,
        requestLoginOtp,
        verifyLoginOtp,
        register,
        logout,
        updateUser,

        isAuthenticated: !!token,
        role: user?.role || null,
        isVerified: user?.verificationStatus === "approved",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Hook
export const useAuth = () => useContext(AuthContext);
