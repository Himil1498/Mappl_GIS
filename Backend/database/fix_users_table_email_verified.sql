-- Fix: Add missing email_verified column to users table
-- Run this SQL in your MySQL database to fix the login error

USE opticonnect;

-- Add email_verified column if it doesn't exist
ALTER TABLE users
ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE AFTER email;

-- Optional: Add email verification timestamp
ALTER TABLE users
ADD COLUMN IF NOT EXISTS email_verified_at DATETIME NULL AFTER email_verified;

-- Update existing users to have email verified (for backward compatibility)
UPDATE users SET email_verified = TRUE WHERE email_verified IS NULL OR email_verified = FALSE;

SELECT 'Users table updated successfully!' as Status;

-- Verify the change
DESCRIBE users;
