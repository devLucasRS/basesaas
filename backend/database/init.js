const pool = require('./config');
const fs = require('fs');
const path = require('path');
const { runMigrations } = require('./migrate');

async function initializeDatabase() {
  try {
    console.log('Initializing database...');
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await pool.query(schema);
    console.log('Database schema created successfully');
    
    // Run migrations
    await runMigrations();
    
    // Verify super admin user exists
    const { rows } = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      ['superadmin@saas.com']
    );
    
    if (rows.length > 0) {
      console.log('Super admin user verified');
    } else {
      console.log('Warning: Super admin user not found');
    }
    
    console.log('Database initialization completed');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

module.exports = { initializeDatabase };
