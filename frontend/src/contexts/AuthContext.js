import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      // Prevent multiple initializations
      if (initialized.current) return;
      initialized.current = true;

      try {
        if (authService.isAuthenticated()) {
          const storedUser = authService.getStoredUser();
          if (storedUser) {
            setUser(storedUser);
            
            // Verify token is still valid
            const result = await authService.getCurrentUser();
            if (result.success) {
              setUser(result.user);
            } else {
              // Token is invalid, clear auth state
              console.log('Token invalid, clearing auth state');
              setUser(null);
            }
          }
        } else {
          console.log('User not authenticated');
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email, password, rememberMe = false) => {
    setLoading(true);
    try {
      console.log('Attempting login for:', email);
      const result = await authService.login(email, password, rememberMe);
      if (result.success) {
        console.log('Login successful, setting user:', result.user);
        setUser(result.user);
        return { success: true };
      } else {
        console.log('Login failed:', result.error);
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.log('Login error:', error);
      return { success: false, error: 'Login failed' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (tenantName, adminEmail, adminPassword, adminFirstName, adminLastName) => {
    setLoading(true);
    try {
      const result = await authService.register(
        tenantName,
        adminEmail,
        adminPassword,
        adminFirstName,
        adminLastName
      );
      if (result.success) {
        setUser(result.user);
        return { success: true };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      return { success: false, error: 'Registration failed' };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setUser(null);
      initialized.current = false; // Reset initialization flag
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const result = await authService.getCurrentUser();
      if (result.success) {
        setUser(result.user);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Refresh user error:', error);
      return false;
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const result = await authService.changePassword(currentPassword, newPassword);
      if (result.success) {
        // Refresh user data to update isFirstLogin status
        const refreshSuccess = await refreshUser();
        if (refreshSuccess) {
          return { success: true };
        } else {
          return { success: false, error: 'Failed to refresh user data' };
        }
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      return { success: false, error: 'Failed to change password' };
    }
  };

  const hasRole = (role) => {
    return user?.role === role;
  };

  const hasAnyRole = (roles) => {
    return roles.includes(user?.role);
  };

  const isSuperAdmin = () => {
    return hasRole('super_admin');
  };

  const isAdmin = () => {
    return hasRole('admin');
  };

  const isManagerOrAdmin = () => {
    return hasAnyRole(['super_admin', 'admin', 'manager']);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    refreshUser,
    changePassword,
    hasRole,
    hasAnyRole,
    isSuperAdmin,
    isAdmin,
    isManagerOrAdmin,
    isAuthenticated: !!user,
    isFirstLogin: user?.isFirstLogin
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
