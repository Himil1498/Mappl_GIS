const bcrypt = require('bcryptjs');

/**
 * Hash password
 * @param {String} password - Plain text password
 * @returns {Promise<String>} Hashed password
 */
const hashPassword = async (password) => {
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    return hashedPassword;
  } catch (error) {
    throw new Error('Error hashing password');
  }
};

/**
 * Compare password with hash
 * @param {String} password - Plain text password
 * @param {String} hashedPassword - Hashed password from database
 * @returns {Promise<Boolean>} True if password matches
 */
const comparePassword = async (password, hashedPassword) => {
  try {
    console.log('🔍 Comparing:', { password, hashedPassword: hashedPassword?.substring(0, 20) + '...' });

    // Validate inputs
    if (!password || !hashedPassword) {
      console.error('❌ Missing password or hash');
      return false;
    }

    const result = await bcrypt.compare(password, hashedPassword);
    console.log('🔐 Comparison result:', result);
    return result;
  } catch (error) {
    console.error('❌ Compare error:', error.message);
    throw new Error('Error comparing passwords');
  }
};

module.exports = {
  hashPassword,
  comparePassword
};
