import api from '../config/api';

const permissionService = {
  // Get all permissions
  async getPermissions() {
    try {
      const response = await api.get('/permissions');
      return { success: true, permissions: response.data.permissions };
    } catch (error) {
      console.error('Get permissions error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch permissions' 
      };
    }
  },

  // Get permissions for a specific role
  async getRolePermissions(role) {
    try {
      const response = await api.get(`/role-permissions?role=${role}`);
      return { success: true, rolePermissions: response.data.rolePermissions };
    } catch (error) {
      console.error('Get role permissions error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch role permissions' 
      };
    }
  },

  // Update permissions for a role
  async updateRolePermissions(role, permissions) {
    try {
      const response = await api.put('/role-permissions', { role, permissions });
      return { success: true, message: response.data.message };
    } catch (error) {
      console.error('Update role permissions error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to update role permissions' 
      };
    }
  },

  // Get current user permissions
  async getUserPermissions() {
    try {
      const response = await api.get('/user-permissions');
      return { success: true, permissions: response.data.permissions };
    } catch (error) {
      console.error('Get user permissions error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to fetch user permissions' 
      };
    }
  },

  // Create new permission (super admin only)
  async createPermission(permission) {
    try {
      const response = await api.post('/permissions', permission);
      return { success: true, permission: response.data.permission };
    } catch (error) {
      console.error('Create permission error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Failed to create permission' 
      };
    }
  }
};

export default permissionService;
