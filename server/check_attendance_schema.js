const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function checkAttendanceColumns() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const [rows] = await connection.execute('DESCRIBE bus_attendance');
    console.log('Columns in bus_attendance table:');
    rows.forEach(r => console.log(`${r.Field} (${r.Type})`));
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await connection.end();
  }
}

checkAttendanceColumns();
