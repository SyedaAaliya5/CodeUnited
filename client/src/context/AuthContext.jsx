import { useCallback, useEffect, useMemo, useState } from 'react';
import { tokenStorage } from '../services/api.js';
import { authService } from '../services/authService.js';
import { AuthContext } from './authContextInstance.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const response = await authService.me();
      setUser(response.data?.user ?? null);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const establishSession = useCallback(({ user: nextUser, token, rememberMe = false }) => {
    if (token) {
      tokenStorage.set(token, { rememberMe });
    }
    setUser(nextUser ?? null);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const response = await authService.login(credentials);
      if (response.data?.requires2FA) {
        return response;
      }
      establishSession({
        user: response.data?.user,
        token: response.data?.token,
        rememberMe: Boolean(credentials.rememberMe),
      });
      return response;
    },
    [establishSession]
  );

  const verifyTwoFactorLogin = useCallback(
    async ({ challengeToken, code, isRecoveryCode = false, rememberMe = false }) => {
      const response = await authService.verifyTwoFactorLogin({
        challengeToken,
        code,
        isRecoveryCode,
      });
      establishSession({
        user: response.data?.user,
        token: response.data?.token,
        rememberMe: Boolean(response.data?.rememberMe ?? rememberMe),
      });
      return response;
    },
    [establishSession]
  );

  const demoLogin = useCallback(async () => {
    const response = await authService.demoLogin();
    establishSession({
      user: response.data?.user,
      token: response.data?.token,
      rememberMe: false, // Store demo session in sessionStorage only
    });
    return response;
  }, [establishSession]);

  const verifyEmail = useCallback(
    async (payload) => {
      const response = await authService.verifyEmail(payload);
      establishSession({
        user: response.data?.user,
        token: response.data?.token,
        rememberMe: false,
      });
      return response;
    },
    [establishSession]
  );

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser ?? null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session even if server logout call fails
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user && user.isEmailVerified),
      isDemo: Boolean(user?.isDemo),
      isLoading,
      login,
      verifyTwoFactorLogin,
      demoLogin,
      verifyEmail,
      logout,
      updateUser,
      refreshSession,
    }),
    [user, isLoading, login, verifyTwoFactorLogin, demoLogin, verifyEmail, logout, updateUser, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
