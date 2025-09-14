import api from '../config/api';

const userService = {
  // Get users list with pagination and filters
  async getUsers(page = 1, limit = 10, role = null) {
    try {
      const params = new URLSearchParams({ page, limit });
      if (role) params.append('role', role);
      
      const response = await api.get(`/users?${params}`);
      return { success: true, ...response.data };
    } catch (error) {
      console.error('Get users error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch users' 
      };
    }
  },

  // Get single user by ID
  async getUserById(userId) {
    try {
      const response = await api.get(`/users/${userId}`);
      return { success: true, user: response.data.user };
    } catch (error) {
      console.error('Get user by ID error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch user' 
      };
    }
  },

  // Create new user
  async createUser(userData) {
    try {
      const response = await api.post('/users', userData);
      return { success: true, user: response.data.user, message: response.data.message };
    } catch (error) {
      console.error('Create user error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to create user' 
      };
    }
  },

  // Update user
  async updateUser(userId, userData) {
    try {
      const response = await api.put(`/users/${userId}`, userData);
      return { success: true, user: response.data.user, message: response.data.message };
    } catch (error) {
      console.error('Update user error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to update user' 
      };
    }
  },

  // Delete user
  async deleteUser(userId) {
    try {
      const response = await api.delete(`/users/${userId}`);
      return { success: true, message: response.data.message };
    } catch (error) {
      console.error('Delete user error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to delete user' 
      };
    }
  },

  // Change user password
  async changeUserPassword(userId, newPassword) {
    try {
      const response = await api.put(`/users/${userId}/password`, { newPassword });
      return { success: true, message: response.data.message };
    } catch (error) {
      console.error('Change user password error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to change password' 
      };
    }
  },

  // Get tenants list (for super admin)
  async getTenants(page = 1, limit = 10) {
    try {
      const response = await api.get(`/tenants?page=${page}&limit=${limit}`);
      return { success: true, ...response.data };
    } catch (error) {
      console.error('Get tenants error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch tenants' 
      };
    }
  }
};

export default userService;