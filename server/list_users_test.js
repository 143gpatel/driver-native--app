const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../server/.env') });

async function listUsers() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const [rows] = await pool.execute('SELECT id, username, password, role, is_active FROM user WHERE username = "demo_driver"');
    console.log('Demo Driver info:');
    console.table(rows);
  } catch (error) {
    console.error('Error fetching users:', error.message);
  } finally {
    await pool.end();
  }
}

listUsers();
