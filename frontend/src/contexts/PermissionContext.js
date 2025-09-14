import React, { createContext, useContext, useState, useEffect } from 'react';
import permissionService from '../services/permissionService';
import { useAuth } from './AuthContext';

const PermissionContext = createContext();

export const usePermission = () => {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error('usePermission must be used within a PermissionProvider');
  }
  return context;
};

export const PermissionProvider = ({ children }) => {
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(false);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const { isAuthenticated, user } = useAuth();

  // Load user permissions only when authenticated and not already loaded
  useEffect(() => {
    if (isAuthenticated && user && !permissionsLoaded) {
      loadUserPermissions();
    } else if (!isAuthenticated) {
      // Clear permissions when not authenticated
      setPermissions({});
      setPermissionsLoaded(false);
    }
  }, [isAuthenticated, user, permissionsLoaded]);

  const loadUserPermissions = async () => {
    setLoading(true);
    try {
      const result = await permissionService.getUserPermissions();
      if (result.success) {
        setPermissions(result.permissions);
        setPermissionsLoaded(true);
      }
    } catch (error) {
      console.error('Failed to load user permissions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check if user has permission for a specific resource and action
  const hasPermission = (resource, action) => {
    if (!permissions[resource]) return false;
    return permissions[resource].includes(action);
  };

  // Check if user has any of the specified permissions
  const hasAnyPermission = (permissionList) => {
    return permissionList.some(({ resource, action }) => 
      hasPermission(resource, action)
    );
  };

  // Check if user has all of the specified permissions
  const hasAllPermissions = (permissionList) => {
    return permissionList.every(({ resource, action }) => 
      hasPermission(resource, action)
    );
  };

  // Helper functions for common permissions
  const canViewUsers = () => hasPermission('users', 'read');
  const canCreateUsers = () => hasPermission('users', 'create');
  const canUpdateUsers = () => hasPermission('users', 'update');
  const canDeleteUsers = () => hasPermission('users', 'delete');

  const canViewTenants = () => hasPermission('tenants', 'read');
  const canManageTenants = () => hasPermission('tenants', 'update');

  const canViewPermissions = () => hasPermission('permissions', 'read');
  const canManagePermissions = () => hasPermission('permissions', 'update');

  const canViewSettings = () => hasPermission('settings', 'read');
  const canManageSettings = () => hasPermission('settings', 'update');

  const value = {
    permissions,
    loading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canViewUsers,
    canCreateUsers,
    canUpdateUsers,
    canDeleteUsers,
    canViewTenants,
    canManageTenants,
    canViewPermissions,
    canManagePermissions,
    canViewSettings,
    canManageSettings,
    refreshPermissions: loadUserPermissions
  };

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
};
