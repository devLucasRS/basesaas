const pool = require('../database/config');

// Check if user has specific permission
async function hasPermission(userRole, resource, action) {
  try {
    const { rows } = await pool.query(`
      SELECT 1
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role = $1 
        AND p.resource = $2 
        AND p.action = $3 
        AND rp.granted = true
    `, [userRole, resource, action]);
    
    return rows.length > 0;
  } catch (error) {
    console.error('Permission check error:', error);
    return false;
  }
}

// Middleware to require specific permission
function requirePermission(resource, action) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        res.statusCode = 401;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ error: 'Authentication required' }));
      }

      const hasAccess = await hasPermission(req.user.role, resource, action);
      
      if (!hasAccess) {
        res.statusCode = 403;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ 
          error: 'Insufficient permissions',
          required: `${resource}:${action}`
        }));
      }
      
      next();
    } catch (error) {
      console.error('Permission middleware error:', error);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ error: 'Permission check failed' }));
    }
  };
}

// Middleware to require any of multiple permissions
function requireAnyPermission(permissions) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        res.statusCode = 401;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ error: 'Authentication required' }));
      }

      // Check if user has any of the required permissions
      for (const { resource, action } of permissions) {
        const hasAccess = await hasPermission(req.user.role, resource, action);
        if (hasAccess) {
          return next();
        }
      }
      
      // No permission found
      res.statusCode = 403;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Insufficient permissions',
        required: permissions
      }));
    } catch (error) {
      console.error('Permission middleware error:', error);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ error: 'Permission check failed' }));
    }
  };
}

// Helper function to get user permissions for frontend
async function getUserPermissions(userRole) {
  try {
    const { rows } = await pool.query(`
      SELECT 
        p.name,
        p.resource,
        p.action
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role = $1 AND rp.granted = true
      ORDER BY p.resource, p.action
    `, [userRole]);
    
    return rows;
  } catch (error) {
    console.error('Get user permissions error:', error);
    return [];
  }
}

module.exports = {
  hasPermission,
  requirePermission,
  requireAnyPermission,
  getUserPermissions
};
