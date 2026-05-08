const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config({ path: 'server/.env' });

async function checkColumns() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const [rows] = await connection.execute('DESCRIBE routes');
    console.log('Columns in routes table:');
    console.log(rows.map(r => r.Field).join(', '));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await connection.end();
  }
}

checkColumns();
