const http = require('http');
require('dotenv').config();

const { initializeDatabase } = require('./database/init');
const { authenticateToken, requireRole, requireSuperAdmin } = require('./middleware/auth');
const { requirePermission } = require('./middleware/permissions');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const permissionRoutes = require('./routes/permissions');

const PORT = process.env.PORT || 9999;

// CORS headers
function setCorsHeaders(res, origin) {
  // Allow any localhost origin for development
  if (origin && origin.includes('localhost')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
}

// Parse JSON body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

// Send JSON response
function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

// Create server
const server = http.createServer(async (req, res) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    setCorsHeaders(res, req.headers.origin);
    res.statusCode = 200;
    res.end();
    return;
  }

  // Set CORS headers
  setCorsHeaders(res, req.headers.origin);

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const path = url.pathname;
    const method = req.method;
    const query = Object.fromEntries(url.searchParams);

    // Add query parameters to request
    req.query = query;

    // Parse URL parameters (like /users/:id)
    req.params = {};
    const pathSegments = path.split('/').filter(segment => segment);
    
    // Handle /users/:id pattern
    if (pathSegments[0] === 'users' && pathSegments[1]) {
      req.params.id = pathSegments[1];
    }

    // Parse request body for POST/PUT requests
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      try {
        req.body = await parseBody(req);
      } catch (error) {
        sendJson(res, 400, { error: 'Invalid JSON body' });
        return;
      }
    }

    // Route handling
    if (path === '/register' && method === 'POST') {
      await authRoutes.register(req, res);
    }
    else if (path === '/login' && method === 'POST') {
      await authRoutes.login(req, res);
    }
    else if (path === '/logout' && method === 'POST') {
      await authRoutes.logout(req, res);
    }
    else if (path === '/change-password' && method === 'POST') {
      await authenticateToken(req, res, () => {
        authRoutes.changePassword(req, res);
      });
    }
    else if (path === '/me' && method === 'GET') {
      await authenticateToken(req, res, () => {
        userRoutes.getMe(req, res);
      });
    }
    else if (path === '/users' && method === 'GET') {
      await authenticateToken(req, res, () => {
        requireRole(['admin', 'manager'])(req, res, () => {
          userRoutes.getUsers(req, res);
        });
      });
    }
    else if (path === '/tenants' && method === 'GET') {
      await authenticateToken(req, res, () => {
        requireSuperAdmin(req, res, () => {
          userRoutes.getTenants(req, res);
        });
      });
    }
    // User CRUD routes
    else if (path === '/users' && method === 'POST') {
      await authenticateToken(req, res, () => {
        requireRole(['admin', 'manager'])(req, res, () => {
          userRoutes.createUser(req, res);
        });
      });
    }
    else if (path.startsWith('/users/') && path.endsWith('/password') && method === 'PUT') {
      await authenticateToken(req, res, () => {
        requireRole(['admin', 'manager'])(req, res, () => {
          userRoutes.changeUserPassword(req, res);
        });
      });
    }
    else if (path.startsWith('/users/') && !path.includes('/password') && method === 'GET') {
      await authenticateToken(req, res, () => {
        requireRole(['admin', 'manager'])(req, res, () => {
          userRoutes.getUserById(req, res);
        });
      });
    }
    else if (path.startsWith('/users/') && !path.includes('/password') && method === 'PUT') {
      await authenticateToken(req, res, () => {
        requireRole(['admin', 'manager'])(req, res, () => {
          userRoutes.updateUser(req, res);
        });
      });
    }
    else if (path.startsWith('/users/') && !path.includes('/password') && method === 'DELETE') {
      await authenticateToken(req, res, () => {
        requireRole(['admin', 'manager'])(req, res, () => {
          userRoutes.deleteUser(req, res);
        });
      });
    }
    // Permissions routes
    else if (path === '/permissions' && method === 'GET') {
      await authenticateToken(req, res, () => {
        requirePermission('permissions', 'read')(req, res, () => {
          permissionRoutes.getPermissions(req, res);
        });
      });
    }
    else if (path === '/role-permissions' && method === 'GET') {
      await authenticateToken(req, res, () => {
        requirePermission('permissions', 'read')(req, res, () => {
          permissionRoutes.getRolePermissions(req, res);
        });
      });
    }
    else if (path === '/role-permissions' && method === 'PUT') {
      await authenticateToken(req, res, () => {
        requirePermission('permissions', 'update')(req, res, () => {
          permissionRoutes.updateRolePermissions(req, res);
        });
      });
    }
    else if (path === '/user-permissions' && method === 'GET') {
      await authenticateToken(req, res, () => {
        permissionRoutes.getUserPermissions(req, res);
      });
    }
    else if (path === '/permissions' && method === 'POST') {
      await authenticateToken(req, res, () => {
        requireSuperAdmin(req, res, () => {
          permissionRoutes.createPermission(req, res);
        });
      });
    }
    else if (path === '/health' && method === 'GET') {
      sendJson(res, 200, { 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    }
    else {
      sendJson(res, 404, { error: 'Route not found' });
    }

  } catch (error) {
    console.error('Server error:', error);
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

// Start server
async function startServer() {
  try {
    // Initialize database
    await initializeDatabase();
    
    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
      console.log(`🌐 CORS Origin: localhost (any port)`);
      console.log(`📋 Available routes:`);
      console.log(`   POST /register - Create new tenant and admin user`);
      console.log(`   POST /login - Authenticate user`);
      console.log(`   POST /logout - Logout user`);
      console.log(`   POST /change-password - Change password (first login)`);
      console.log(`   GET  /me - Get current user info (auth required)`);
      console.log(`   GET  /users - Get users list (admin/manager required)`);
      console.log(`   POST /users - Create new user (admin/manager required)`);
      console.log(`   GET  /users/:id - Get single user (admin/manager required)`);
      console.log(`   PUT  /users/:id - Update user (admin/manager required)`);
      console.log(`   DELETE /users/:id - Delete user (admin/manager required)`);
      console.log(`   PUT  /users/:id/password - Change user password (admin/manager required)`);
      console.log(`   GET  /tenants - Get tenants list (super admin required)`);
      console.log(`   GET  /permissions - Get all permissions (permissions:read required)`);
      console.log(`   GET  /role-permissions - Get role permissions (permissions:read required)`);
      console.log(`   PUT  /role-permissions - Update role permissions (permissions:update required)`);
      console.log(`   GET  /user-permissions - Get current user permissions (auth required)`);
      console.log(`   POST /permissions - Create new permission (super admin required)`);
      console.log(`   GET  /health - Health check`);
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

// Start the server
startServer();
