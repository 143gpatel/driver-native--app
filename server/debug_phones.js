
const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkColumns() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'conceptschool',
  });

  try {
    const [students] = await pool.execute('SELECT id, full_name, phone_no, parent_phone_no, parent_name FROM student LIMIT 10');
    console.log('Student data sample:');
    console.table(students);

    const [guardians] = await pool.execute("SHOW TABLES LIKE 'guardian%'");
    console.log('Guardian related tables:', guardians);

    const [parents] = await pool.execute("SHOW TABLES LIKE 'parent%'");
    console.log('Parent related tables:', parents);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

checkColumns();
