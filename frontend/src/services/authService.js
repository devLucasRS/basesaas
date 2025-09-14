import api from '../config/api';

export const authService = {
  // Login user
  async login(email, password, rememberMe = false) {
    try {
      const response = await api.post('/login', { email, password });
      const { user, token } = response.data;
      
      // Store token and user info
      if (rememberMe) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('rememberMe', 'true');
      } else {
        sessionStorage.setItem('token', token);
        sessionStorage.setItem('user', JSON.stringify(user));
        localStorage.removeItem('rememberMe');
      }
      
      return { success: true, user, token };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Login failed'
      };
    }
  },

  // Register new tenant and admin user
  async register(tenantName, adminEmail, adminPassword, adminFirstName, adminLastName) {
    try {
      const response = await api.post('/register', {
        tenantName,
        adminEmail,
        adminPassword,
        adminFirstName,
        adminLastName
      });
      const { user, token } = response.data;
      
      // Store token and user info
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      return { success: true, user, token };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Registration failed'
      };
    }
  },

  // Logout user
  async logout() {
    try {
      await api.post('/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear both storages regardless of API response
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('rememberMe');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
    }
  },

  // Get current user info
  async getCurrentUser() {
    try {
      const response = await api.get('/me');
      const { user } = response.data;
      
      // Update stored user info in the correct storage
      const rememberMe = localStorage.getItem('rememberMe');
      if (rememberMe) {
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        sessionStorage.setItem('user', JSON.stringify(user));
      }
      
      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Failed to get user info'
      };
    }
  },

  // Check if user is authenticated
  isAuthenticated() {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const user = localStorage.getItem('user') || sessionStorage.getItem('user');
    return !!(token && user);
  },

  // Get stored user info
  getStoredUser() {
    try {
      const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch (error) {
      console.error('Error parsing stored user:', error);
      return null;
    }
  },

  // Check if user has specific role
  hasRole(role) {
    const user = this.getStoredUser();
    return user?.role === role;
  },

  // Check if user has any of the specified roles
  hasAnyRole(roles) {
    const user = this.getStoredUser();
    return roles.includes(user?.role);
  },

  // Check if user is super admin
  isSuperAdmin() {
    return this.hasRole('super_admin');
  },

  // Check if user is admin
  isAdmin() {
    return this.hasRole('admin');
  },

  // Check if user is manager or admin
  isManagerOrAdmin() {
    return this.hasAnyRole(['admin', 'manager']);
  },

  // Change password (first login)
  async changePassword(currentPassword, newPassword) {
    try {
      const response = await api.post('/change-password', { 
        currentPassword, 
        newPassword 
      });
      
      return { success: true, message: response.data.message };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || 'Failed to change password'
      };
    }
  }
};
