const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

async function resetPassword() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const hashedPassword = await bcrypt.hash('demo123', 12);
    await pool.execute('UPDATE user SET password = ? WHERE username = "demo_driver"', [hashedPassword]);
    console.log('Password for demo_driver reset to demo123');
    
    await pool.execute('UPDATE user SET password = ? WHERE username = "demo_school"', [hashedPassword]);
    console.log('Password for demo_school reset to demo123');
  } catch (error) {
    console.error('Error resetting password:', error.message);
  } finally {
    await pool.end();
  }
}

resetPassword();
