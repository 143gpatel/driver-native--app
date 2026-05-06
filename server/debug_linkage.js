
const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkLinkage() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'conceptschool',
  });

  try {
    const [pgCols] = await pool.execute('DESCRIBE parentguardian');
    console.log('parentguardian columns:');
    console.table(pgCols);

    const [pCols] = await pool.execute('DESCRIBE parent');
    console.log('parent columns:');
    console.table(pCols);

    // Try to find a link
    const [links] = await pool.execute(`
      SELECT s.id as student_id, s.full_name, p.full_name as parent_name, p.phone_no as parent_phone
      FROM student s
      JOIN parentguardian pg ON pg.student_id = s.id
      JOIN parent p ON p.id = pg.parent_id
      LIMIT 5
    `);
    console.log('Linkage sample:');
    console.table(links);

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

checkLinkage();
