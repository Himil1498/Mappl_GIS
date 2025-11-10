const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function fixPassword() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'H!m!l@1498@!!',
    database: 'opticonnect_gis'
  });

  try {
    const email = 'ved1498@gmail.com';
    const password = 'Ved@1498';

    console.log('\n🔄 Fixing password for:', email);
    console.log('🔑 Password to set:', password);

    // Generate fresh hash
    console.log('\n⏳ Generating bcrypt hash...');
    const passwordHash = await bcrypt.hash(password, 10);

    console.log('✅ Password hash generated successfully');
    console.log('📝 Hash preview:', passwordHash.substring(0, 30) + '...');
    console.log('📏 Full hash length:', passwordHash.length, 'characters');

    // Update the user
    console.log('\n⏳ Updating database...');
    const [result] = await connection.execute(
      'UPDATE users SET password_hash = ? WHERE email = ?',
      [passwordHash, email]
    );

    if (result.affectedRows === 0) {
      console.log('❌ User not found!');
      console.log('💡 Creating new user instead...');

      // Create new user
      await connection.execute(
        `INSERT INTO users (
          username, email, password_hash, full_name, role,
          is_active, email_verified, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          'ved1498',
          email,
          passwordHash,
          'Ved Administrator',
          'admin',
          1,
          1
        ]
      );
      console.log('✅ New user created!');
    } else {
      console.log('✅ Password updated successfully!');
      console.log('📊 Rows affected:', result.affectedRows);
    }

    // Verify by testing the hash
    console.log('\n🔍 Running verification test...');
    const [users] = await connection.execute(
      'SELECT id, username, email, password_hash, role, is_active, email_verified FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      console.log('❌ User not found after update!');
      return;
    }

    const user = users[0];
    console.log('\n📋 User Details:');
    console.log('   ID:', user.id);
    console.log('   Username:', user.username);
    console.log('   Email:', user.email);
    console.log('   Role:', user.role);
    console.log('   Active:', user.is_active ? '✅ Yes' : '❌ No');
    console.log('   Email Verified:', user.email_verified ? '✅ Yes' : '❌ No');

    // Test password comparison
    const isValid = await bcrypt.compare(password, user.password_hash);

    console.log('\n🔐 Password Verification Test:');
    console.log('   Input Password:', password);
    console.log('   Hash from DB:', user.password_hash.substring(0, 30) + '...');
    console.log('   Match Result:', isValid ? '✅ VALID' : '❌ INVALID');

    if (isValid) {
      console.log('\n╔═══════════════════════════════════════════════════════╗');
      console.log('║           🎉 SUCCESS! LOGIN CREDENTIALS              ║');
      console.log('╚═══════════════════════════════════════════════════════╝');
      console.log('');
      console.log('  📧 Email:    ved1498@gmail.com');
      console.log('  👤 Username: ved1498');
      console.log('  🔑 Password: Ved@1498');
      console.log('  👔 Role:     admin');
      console.log('');
      console.log('╔═══════════════════════════════════════════════════════╗');
      console.log('║  ✅ You can now login to the application!            ║');
      console.log('╚═══════════════════════════════════════════════════════╝');
      console.log('');
    } else {
      console.log('\n❌ ERROR: Password verification failed!');
      console.log('💡 Please try running this script again or contact support.');
    }

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error('📝 Full error:', error);
  } finally {
    await connection.end();
    console.log('\n🔌 Database connection closed\n');
  }
}

// Run the function
console.log('\n╔═══════════════════════════════════════════════════════╗');
console.log('║       PASSWORD FIX SCRIPT FOR OPTICONNECT GIS        ║');
console.log('╚═══════════════════════════════════════════════════════╝\n');

fixPassword();
