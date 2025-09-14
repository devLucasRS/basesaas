const pool = require('../database/config');
const bcrypt = require('bcryptjs');
const { sendJson } = require('../utils/response');

// GET /me - Get current user info
async function getMe(req, res) {
  try {
    // User info is already available from auth middleware
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      user: req.user
    }));
  } catch (error) {
    console.error('Get me error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'GET_ME_ERROR'
    }));
  }
}

// GET /users - Get users (admin only)
async function getUsers(req, res) {
  try {
    const { page = 1, limit = 10, role } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at,
             t.name as tenant_name
      FROM users u
      LEFT JOIN tenants t ON u.tenant_id = t.id
      WHERE 1=1
    `;
    
    const queryParams = [];
    let paramCount = 0;

    // Super admin can see all users, others only see users from their tenant
    if (req.user.role !== 'super_admin') {
      paramCount++;
      query += ` AND u.tenant_id = $${paramCount}`;
      queryParams.push(req.user.tenantId);
    }

    // Filter by role if provided
    if (role) {
      paramCount++;
      query += ` AND u.role = $${paramCount}`;
      queryParams.push(role);
    }

    // Add pagination
    paramCount++;
    query += ` ORDER BY u.created_at DESC LIMIT $${paramCount}`;
    queryParams.push(limit);

    paramCount++;
    query += ` OFFSET $${paramCount}`;
    queryParams.push(offset);

    const usersResult = await pool.query(query, queryParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamCount = 0;

    if (req.user.role !== 'super_admin') {
      countParamCount++;
      countQuery += ` AND u.tenant_id = $${countParamCount}`;
      countParams.push(req.user.tenantId);
    }

    if (role) {
      countParamCount++;
      countQuery += ` AND u.role = $${countParamCount}`;
      countParams.push(role);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      users: usersResult.rows.map(user => ({
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        isActive: user.is_active,
        tenantName: user.tenant_name,
        createdAt: user.created_at
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }));

  } catch (error) {
    console.error('Get users error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'GET_USERS_ERROR'
    }));
  }
}

// GET /tenants - Get tenants (super admin only)
async function getTenants(req, res) {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const tenantsQuery = `
      SELECT t.id, t.name, t.domain, t.is_active, t.created_at,
             COUNT(u.id) as user_count
      FROM tenants t
      LEFT JOIN users u ON t.id = u.tenant_id
      GROUP BY t.id, t.name, t.domain, t.is_active, t.created_at
      ORDER BY t.created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const tenantsResult = await pool.query(tenantsQuery, [limit, offset]);

    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) as total FROM tenants');
    const total = parseInt(countResult.rows[0].total);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      tenants: tenantsResult.rows.map(tenant => ({
        id: tenant.id,
        name: tenant.name,
        domain: tenant.domain,
        isActive: tenant.is_active,
        userCount: parseInt(tenant.user_count),
        createdAt: tenant.created_at
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }));

  } catch (error) {
    console.error('Get tenants error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'GET_TENANTS_ERROR'
    }));
  }
}

// POST /users - Create new user
async function createUser(req, res) {
  try {
    const { email, password, firstName, lastName, role, tenantId, isActive = true } = req.body;

    // Validation
    if (!email || !password || !firstName || !lastName || !role) {
      return sendJson(res, 400, { error: 'All fields are required' });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return sendJson(res, 409, { error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Determine tenant_id based on user role and requester
    let finalTenantId = tenantId;
    if (req.user.role !== 'super_admin' && role !== 'super_admin') {
      finalTenantId = req.user.tenantId; // Non-super-admin can only create users in their tenant
    }

    // Super admin can create super admin users without tenant
    if (role === 'super_admin' && req.user.role === 'super_admin') {
      finalTenantId = null;
    }

    // Create user
    const result = await pool.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role, tenant_id, is_active, is_first_login)
      VALUES ($1, $2, $3, $4, $5, $6, $7, true)
      RETURNING id, email, first_name, last_name, role, tenant_id, is_active, created_at
    `, [email, hashedPassword, firstName, lastName, role, finalTenantId, isActive]);

    const user = result.rows[0];

    // Get tenant name if applicable
    let tenantName = null;
    if (finalTenantId) {
      const tenantResult = await pool.query('SELECT name FROM tenants WHERE id = $1', [finalTenantId]);
      tenantName = tenantResult.rows[0]?.name;
    }

    sendJson(res, 201, {
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: user.tenant_id,
        tenantName,
        isActive: user.is_active,
        createdAt: user.created_at
      }
    });

  } catch (error) {
    console.error('Create user error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'CREATE_USER_ERROR' });
  }
}

// PUT /users/:id - Update user
async function updateUser(req, res) {
  try {
    const userId = req.params?.id;

    if (!userId) {
      return sendJson(res, 400, { error: 'User ID is required' });
    }
    const { email, firstName, lastName, role, isActive } = req.body;

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [userId]
    );

    if (existingUser.rows.length === 0) {
      return sendJson(res, 404, { error: 'User not found' });
    }

    const user = existingUser.rows[0];

    // Permission checks
    if (req.user.role !== 'super_admin') {
      // Non-super-admin can only update users in their tenant
      if (user.tenant_id !== req.user.tenantId) {
        return sendJson(res, 403, { error: 'Insufficient permissions' });
      }
      
      // Non-super-admin cannot change roles to super_admin
      if (role === 'super_admin') {
        return sendJson(res, 403, { error: 'Cannot assign super admin role' });
      }
    }

    // Check if email is being changed and if new email already exists
    if (email && email !== user.email) {
      const emailCheck = await pool.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [email, userId]
      );

      if (emailCheck.rows.length > 0) {
        return sendJson(res, 409, { error: 'Email already exists' });
      }
    }

    // Update user
    const result = await pool.query(`
      UPDATE users 
      SET email = COALESCE($2, email),
          first_name = COALESCE($3, first_name),
          last_name = COALESCE($4, last_name),
          role = COALESCE($5, role),
          is_active = COALESCE($6, is_active),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, email, first_name, last_name, role, tenant_id, is_active, updated_at
    `, [userId, email, firstName, lastName, role, isActive]);

    const updatedUser = result.rows[0];

    // Get tenant name
    let tenantName = null;
    if (updatedUser.tenant_id) {
      const tenantResult = await pool.query('SELECT name FROM tenants WHERE id = $1', [updatedUser.tenant_id]);
      tenantName = tenantResult.rows[0]?.name;
    }

    sendJson(res, 200, {
      message: 'User updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.first_name,
        lastName: updatedUser.last_name,
        role: updatedUser.role,
        tenantId: updatedUser.tenant_id,
        tenantName,
        isActive: updatedUser.is_active,
        updatedAt: updatedUser.updated_at
      }
    });

  } catch (error) {
    console.error('Update user error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'UPDATE_USER_ERROR' });
  }
}

// DELETE /users/:id - Delete user
async function deleteUser(req, res) {
  try {
    const userId = req.params?.id;

    if (!userId) {
      return sendJson(res, 400, { error: 'User ID is required' });
    }

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [userId]
    );

    if (existingUser.rows.length === 0) {
      return sendJson(res, 404, { error: 'User not found' });
    }

    const user = existingUser.rows[0];

    // Permission checks
    if (req.user.role !== 'super_admin') {
      // Non-super-admin can only delete users in their tenant
      if (user.tenant_id !== req.user.tenantId) {
        return sendJson(res, 403, { error: 'Insufficient permissions' });
      }
    }

    // Prevent deleting self
    if (userId === req.user.id) {
      return sendJson(res, 400, { error: 'Cannot delete your own account' });
    }

    // Delete user
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);

    sendJson(res, 200, { message: 'User deleted successfully' });

  } catch (error) {
    console.error('Delete user error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'DELETE_USER_ERROR' });
  }
}

// PUT /users/:id/password - Change user password
async function changeUserPassword(req, res) {
  try {
    const userId = req.params?.id;

    if (!userId) {
      return sendJson(res, 400, { error: 'User ID is required' });
    }
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return sendJson(res, 400, { error: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [userId]
    );

    if (existingUser.rows.length === 0) {
      return sendJson(res, 404, { error: 'User not found' });
    }

    const user = existingUser.rows[0];

    // Permission checks
    if (req.user.role !== 'super_admin') {
      // Non-super-admin can only change passwords for users in their tenant
      if (user.tenant_id !== req.user.tenantId) {
        return sendJson(res, 403, { error: 'Insufficient permissions' });
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1, is_first_login = true, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [hashedPassword, userId]
    );

    sendJson(res, 200, { message: 'Password changed successfully' });

  } catch (error) {
    console.error('Change user password error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'CHANGE_USER_PASSWORD_ERROR' });
  }
}

// GET /users/:id - Get single user
async function getUserById(req, res) {
  try {
    const userId = req.params?.id;

    if (!userId) {
      return sendJson(res, 400, { error: 'User ID is required' });
    }

    const result = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at, u.updated_at,
             t.name as tenant_name
      FROM users u
      LEFT JOIN tenants t ON u.tenant_id = t.id
      WHERE u.id = $1
    `, [userId]);

    if (result.rows.length === 0) {
      return sendJson(res, 404, { error: 'User not found' });
    }

    const user = result.rows[0];

    // Permission checks
    if (req.user.role !== 'super_admin') {
      // Non-super-admin can only view users in their tenant
      if (user.tenant_id !== req.user.tenantId) {
        return sendJson(res, 403, { error: 'Insufficient permissions' });
      }
    }

    sendJson(res, 200, {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: user.tenant_id,
        tenantName: user.tenant_name,
        isActive: user.is_active,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      }
    });

  } catch (error) {
    console.error('Get user by ID error:', error);
    sendJson(res, 500, { error: 'Internal server error', code: 'GET_USER_BY_ID_ERROR' });
  }
}

module.exports = {
  getMe,
  getUsers,
  getTenants,
  createUser,
  updateUser,
  deleteUser,
  changeUserPassword,
  getUserById
};
