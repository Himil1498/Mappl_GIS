-- Fix: Add missing email_verified column to users table
-- This version works with all MySQL versions

USE opticonnect_gis;

-- Check if column exists and add it if not
-- Method 1: Try to add, ignore error if exists
ALTER TABLE users
ADD COLUMN email_verified BOOLEAN DEFAULT FALSE AFTER email;

-- If the above fails because column exists, that's OK - just continue

-- Add email verification timestamp
ALTER TABLE users
ADD COLUMN email_verified_at DATETIME NULL AFTER email_verified;

-- Update existing users to have email verified (for backward compatibility)
UPDATE users SET email_verified = TRUE WHERE email_verified = FALSE OR email_verified IS NULL;

SELECT 'Users table updated successfully!' as Status;

-- Verify the change
DESCRIBE users;
