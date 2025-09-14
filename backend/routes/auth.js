const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const pool = require('../database/config');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Helper function to create JWT token
function createToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// Helper function to save session to database
async function saveSession(userId, token) {
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours from now

  await pool.query(
    'INSERT INTO sessions (user_id, token, expires_at) VALUES ($1, $2, $3)',
    [userId, token, expiresAt]
  );
}

// POST /register - Create new tenant with admin user
async function register(req, res) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const { 
      tenantName, 
      adminEmail, 
      adminPassword, 
      adminFirstName, 
      adminLastName 
    } = req.body;

    // Validate required fields
    if (!tenantName || !adminEmail || !adminPassword || !adminFirstName || !adminLastName) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'All fields are required',
        code: 'MISSING_FIELDS'
      }));
    }

    // Check if email already exists
    const existingUser = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [adminEmail]
    );

    if (existingUser.rows.length > 0) {
      res.statusCode = 409;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'Email already registered',
        code: 'EMAIL_EXISTS'
      }));
    }

    // Create tenant
    const tenantResult = await client.query(
      'INSERT INTO tenants (name) VALUES ($1) RETURNING id, name',
      [tenantName]
    );

    const tenant = tenantResult.rows[0];

    // Hash password
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    // Create admin user
    const userResult = await client.query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, first_name, last_name, role`,
      [tenant.id, adminEmail, passwordHash, adminFirstName, adminLastName, 'admin']
    );

    const user = userResult.rows[0];

    // Create token
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      tenantId: tenant.id
    };

    const token = createToken(tokenPayload);

    // Save session
    await saveSession(user.id, token);

    await client.query('COMMIT');

    res.statusCode = 201;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      message: 'Tenant and admin user created successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: tenant.id,
        tenantName: tenant.name,
        isFirstLogin: true
      },
      token,
      expiresIn: JWT_EXPIRES_IN
    }));

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Registration error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'REGISTRATION_ERROR'
    }));
  } finally {
    client.release();
  }
}

// POST /login - Authenticate user
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'Email and password are required',
        code: 'MISSING_CREDENTIALS'
      }));
    }

    // Find user with tenant info
    const userQuery = `
      SELECT u.*, t.name as tenant_name
      FROM users u
      LEFT JOIN tenants t ON u.tenant_id = t.id
      WHERE u.email = $1 AND u.is_active = true
    `;

    const userResult = await pool.query(userQuery, [email]);

    if (userResult.rows.length === 0) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS'
      }));
    }

    const user = userResult.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS'
      }));
    }

    // Create token
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenant_id
    };

    const token = createToken(tokenPayload);

    // Save session
    await saveSession(user.id, token);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: user.tenant_id,
        tenantName: user.tenant_name,
        isFirstLogin: user.is_first_login
      },
      token,
      expiresIn: JWT_EXPIRES_IN
    }));

  } catch (error) {
    console.error('Login error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'LOGIN_ERROR'
    }));
  }
}

// POST /logout - Logout user
async function logout(req, res) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      // Deactivate session
      await pool.query(
        'UPDATE sessions SET is_active = false WHERE token = $1',
        [token]
      );
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ message: 'Logout successful' }));
  } catch (error) {
    console.error('Logout error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'LOGOUT_ERROR'
    }));
  }
}

// POST /change-password - Change password on first login
async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'Current password and new password are required',
        code: 'MISSING_PASSWORDS'
      }));
    }

    if (newPassword.length < 6) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'New password must be at least 6 characters long',
        code: 'PASSWORD_TOO_SHORT'
      }));
    }

    // Get user info
    const userQuery = `
      SELECT u.*, t.name as tenant_name
      FROM users u
      LEFT JOIN tenants t ON u.tenant_id = t.id
      WHERE u.id = $1 AND u.is_active = true
    `;

    const userResult = await pool.query(userQuery, [req.user.id]);

    if (userResult.rows.length === 0) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      }));
    }

    const user = userResult.rows[0];

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isValidPassword) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        error: 'Current password is incorrect',
        code: 'INVALID_CURRENT_PASSWORD'
      }));
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password and set is_first_login to false
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, is_first_login = false, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [newPasswordHash, req.user.id]
    );

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      message: 'Password changed successfully'
    }));

  } catch (error) {
    console.error('Change password error:', error);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      error: 'Internal server error',
      code: 'CHANGE_PASSWORD_ERROR'
    }));
  }
}

module.exports = {
  register,
  login,
  logout,
  changePassword
};
