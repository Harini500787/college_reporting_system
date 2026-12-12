import { useCallback, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../services/api';
import { getMyProfile, loginUser } from '../services/authService';
import { AuthContext } from './authContextValue';

function isTokenExpired(token) {
  if (!token || typeof token !== 'string') return true;
  const parts = token.split('.');
  if (parts.length !== 3) return true;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (!payload || typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!stored || isTokenExpired(stored)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
    return stored;
  });

  const [user, setUser] = useState(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken || isTokenExpired(storedToken)) {
      return null;
    }
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    return Boolean(storedToken && !isTokenExpired(storedToken));
  });

  const clearAuth = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const currentToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!currentToken || isTokenExpired(currentToken)) {
      clearAuth();
      setLoading(false);
      return null;
    }

    try {
      const response = await getMyProfile();
      const profile = response.data;
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
      setToken(currentToken);
      setUser(profile);
      return profile;
    } catch {
      clearAuth();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (storedToken && !isTokenExpired(storedToken)) {
      getMyProfile()
        .then((response) => {
          if (!active) return;
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.data));
          setUser(response.data);
        })
        .catch(() => {
          if (active) clearAuth();
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [clearAuth]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth();
    };
    window.addEventListener('onespace:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('onespace:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  const login = async (email, password, portal) => {
    const response = await loginUser({ email, password, portal });
    const data = response.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    setToken(data.token);

    let profile = {
      userId: data.userId,
      name: data.name,
      email: data.email,
      role: data.role,
    };

    try {
      const profileRes = await getMyProfile();
      profile = profileRes.data;
    } catch {
      // Fall back to login payload if profile fetch fails transiently
    }

    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return profile;
  };

  const logout = useCallback(() => {
    clearAuth();
  }, [clearAuth]);

  const updateStoredUser = useCallback((updatedProfile) => {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedProfile));
    setUser(updatedProfile);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token && !isTokenExpired(token)),
        login,
        logout,
        refreshProfile,
        updateStoredUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
