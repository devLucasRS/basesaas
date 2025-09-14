const jwt = require('jsonwebtoken');
const pool = require('../database/config');

const JWT_SECRET = process.env.JWT_SECRET;

async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Access token required',
        code: 'MISSING_TOKEN'
      }));
    }

    // Verify JWT token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if session exists and is active
    const sessionQuery = `
      SELECT s.*, u.*, t.name as tenant_name
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN tenants t ON u.tenant_id = t.id
      WHERE s.token = $1 AND s.is_active = true AND s.expires_at > NOW()
    `;
    
    const sessionResult = await pool.query(sessionQuery, [token]);
    
    if (sessionResult.rows.length === 0) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      }));
    }

    const session = sessionResult.rows[0];
    
    // Add user info to request
    req.user = {
      id: session.user_id,
      email: session.email,
      firstName: session.first_name,
      lastName: session.last_name,
      role: session.role,
      tenantId: session.tenant_id,
      tenantName: session.tenant_name,
      sessionId: session.id,
      isFirstLogin: session.is_first_login
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Invalid token',
        code: 'INVALID_TOKEN'
      }));
    }
    
    if (error.name === 'TokenExpiredError') {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Token expired',
        code: 'TOKEN_EXPIRED'
      }));
    }
    
    console.error('Auth middleware error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ 
      error: 'Internal server error',
      code: 'AUTH_ERROR'
    }));
  }
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      }));
    }

    const userRole = req.user.role;
    
    // Super admin can access everything
    if (userRole === 'super_admin') {
      return next();
    }

    // Check if user role is in allowed roles
    if (!roles.includes(userRole)) {
      res.statusCode = 403;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ 
        error: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS',
        required: roles,
        current: userRole
      }));
    }

    next();
  };
}

function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ 
      error: 'Authentication required',
      code: 'AUTH_REQUIRED'
    }));
  }

  if (req.user.role !== 'super_admin') {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ 
      error: 'Super admin access required',
      code: 'SUPER_ADMIN_REQUIRED'
    }));
  }

  next();
}

module.exports = {
  authenticateToken,
  requireRole,
  requireSuperAdmin
};
