-- Migration: Add is_first_login field to users table
-- Date: 2024-01-01
-- Description: Adds is_first_login boolean field to track if user needs to change password on first login

-- Add the is_first_login column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_first_login BOOLEAN DEFAULT true;

-- Update existing users to have is_first_login = true (they need to change password)
UPDATE users SET is_first_login = true WHERE is_first_login IS NULL;

-- Make sure the super admin user has is_first_login = true
UPDATE users SET is_first_login = true WHERE email = 'superadmin@saas.com';

-- Add comment to the column
COMMENT ON COLUMN users.is_first_login IS 'Indicates if this is the users first login and needs to change password';
