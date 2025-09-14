const pool = require('../database/config');
const { sendJson } = require('../utils/response');

// GET /permissions - Get all permissions
async function getPermissions(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT 
        p.id,
        p.name,
        p.description,
        p.resource,
        p.action,
        p.created_at,
        p.updated_at
      FROM permissions p
      ORDER BY p.resource, p.action
    `);
    
    sendJson(res, 200, { permissions: rows });
  } catch (error) {
    console.error('Get permissions error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'GET_PERMISSIONS_ERROR' });
  }
}

// GET /role-permissions - Get permissions for a specific role
async function getRolePermissions(req, res) {
  try {
    const { role } = req.query;
    
    if (!role) {
      return sendJson(res, 400, { error: 'Role parameter is required' });
    }

    const { rows } = await pool.query(`
      SELECT 
        p.id,
        p.name,
        p.description,
        p.resource,
        p.action,
        rp.granted,
        rp.created_at,
        rp.updated_at
      FROM permissions p
      LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role = $1
      ORDER BY p.resource, p.action
    `, [role]);
    
    sendJson(res, 200, { rolePermissions: rows });
  } catch (error) {
    console.error('Get role permissions error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'GET_ROLE_PERMISSIONS_ERROR' });
  }
}

// PUT /role-permissions - Update permissions for a role
async function updateRolePermissions(req, res) {
  try {
    const { role, permissions } = req.body;
    
    if (!role || !Array.isArray(permissions)) {
      return sendJson(res, 400, { error: 'Role and permissions array are required' });
    }

    // Validate role
    const validRoles = ['super_admin', 'admin', 'manager', 'user'];
    if (!validRoles.includes(role)) {
      return sendJson(res, 400, { error: 'Invalid role' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // Delete existing permissions for this role
      await client.query('DELETE FROM role_permissions WHERE role = $1', [role]);
      
      // Insert new permissions
      for (const permission of permissions) {
        if (permission.granted) {
          await client.query(`
            INSERT INTO role_permissions (role, permission_id, granted)
            VALUES ($1, $2, $3)
            ON CONFLICT (role, permission_id) DO UPDATE SET granted = $3
          `, [role, permission.permissionId, permission.granted]);
        }
      }
      
      await client.query('COMMIT');
      sendJson(res, 200, { message: 'Role permissions updated successfully' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Update role permissions error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'UPDATE_ROLE_PERMISSIONS_ERROR' });
  }
}

// GET /user-permissions - Get effective permissions for current user
async function getUserPermissions(req, res) {
  try {
    const { role } = req.user;
    
    const { rows } = await pool.query(`
      SELECT 
        p.name,
        p.resource,
        p.action
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role = $1 AND rp.granted = true
      ORDER BY p.resource, p.action
    `, [role]);
    
    // Convert to a more usable format
    const permissions = rows.reduce((acc, perm) => {
      if (!acc[perm.resource]) {
        acc[perm.resource] = [];
      }
      acc[perm.resource].push(perm.action);
      return acc;
    }, {});
    
    sendJson(res, 200, { permissions });
  } catch (error) {
    console.error('Get user permissions error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'GET_USER_PERMISSIONS_ERROR' });
  }
}

// POST /permissions - Create new permission (super admin only)
async function createPermission(req, res) {
  try {
    const { name, description, resource, action } = req.body;
    
    if (!name || !resource || !action) {
      return sendJson(res, 400, { error: 'Name, resource, and action are required' });
    }

    const { rows } = await pool.query(`
      INSERT INTO permissions (name, description, resource, action)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, description, resource, action, created_at, updated_at
    `, [name, description, resource, action]);
    
    sendJson(res, 201, { permission: rows[0] });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return sendJson(res, 409, { error: 'Permission already exists' });
    }
    console.error('Create permission error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'CREATE_PERMISSION_ERROR' });
  }
}

module.exports = {
  getPermissions,
  getRolePermissions,
  updateRolePermissions,
  getUserPermissions,
  createPermission
};
