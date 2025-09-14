-- Create permissions system tables
-- Migration: 002_create_permissions_system.sql

-- Create permissions table
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    resource VARCHAR(50) NOT NULL, -- e.g., 'users', 'tenants', 'dashboard'
    action VARCHAR(50) NOT NULL,   -- e.g., 'read', 'create', 'update', 'delete'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create role_permissions table (many-to-many relationship)
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role VARCHAR(50) NOT NULL,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(role, permission_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_permissions_resource ON permissions(resource);
CREATE INDEX IF NOT EXISTS idx_permissions_action ON permissions(action);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id);

-- Insert default permissions
INSERT INTO permissions (name, description, resource, action) VALUES
-- Dashboard permissions
('dashboard.view', 'View dashboard', 'dashboard', 'read'),
('dashboard.analytics', 'View analytics', 'dashboard', 'read'),

-- User management permissions
('users.view', 'View users list', 'users', 'read'),
('users.create', 'Create new users', 'users', 'create'),
('users.update', 'Update user information', 'users', 'update'),
('users.delete', 'Delete users', 'users', 'delete'),
('users.change_role', 'Change user roles', 'users', 'update'),
('users.activate_deactivate', 'Activate/deactivate users', 'users', 'update'),

-- Tenant management permissions
('tenants.view', 'View tenants list', 'tenants', 'read'),
('tenants.create', 'Create new tenants', 'tenants', 'create'),
('tenants.update', 'Update tenant information', 'tenants', 'update'),
('tenants.delete', 'Delete tenants', 'tenants', 'delete'),
('tenants.activate_deactivate', 'Activate/deactivate tenants', 'tenants', 'update'),

-- Settings permissions
('settings.view', 'View system settings', 'settings', 'read'),
('settings.update', 'Update system settings', 'settings', 'update'),
('permissions.view', 'View permissions', 'permissions', 'read'),
('permissions.manage', 'Manage role permissions', 'permissions', 'update')

ON CONFLICT (name) DO NOTHING;

-- Insert default role permissions
-- Super Admin gets all permissions
INSERT INTO role_permissions (role, permission_id, granted)
SELECT 'super_admin', p.id, true
FROM permissions p
WHERE NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role = 'super_admin' AND rp.permission_id = p.id
);

-- Admin permissions (most permissions except super admin stuff)
INSERT INTO role_permissions (role, permission_id, granted)
SELECT 'admin', p.id, true
FROM permissions p
WHERE p.name NOT LIKE 'tenants.%' 
  AND p.name NOT LIKE 'permissions.%'
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role = 'admin' AND rp.permission_id = p.id
);

-- Manager permissions (limited management)
INSERT INTO role_permissions (role, permission_id, granted)
SELECT 'manager', p.id, true
FROM permissions p
WHERE p.name IN (
    'dashboard.view',
    'dashboard.analytics',
    'users.view',
    'users.create',
    'users.update',
    'settings.view'
) AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role = 'manager' AND rp.permission_id = p.id
);

-- User permissions (basic read access)
INSERT INTO role_permissions (role, permission_id, granted)
SELECT 'user', p.id, true
FROM permissions p
WHERE p.name IN (
    'dashboard.view'
) AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role = 'user' AND rp.permission_id = p.id
);
