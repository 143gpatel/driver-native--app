const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../server/.env') });

async function checkColumns(tableName) {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const [rows] = await connection.execute(`DESCRIBE ${tableName}`);
    console.log(`Columns in ${tableName} table:`);
    console.log(rows.map(r => r.Field).join(', '));
  } catch (err) {
    console.error(`Error describing ${tableName}:`, err.message);
  } finally {
    await connection.end();
  }
}

async function main() {
  await checkColumns('vehicle_health_checklists');
  await checkColumns('school_vehicles');
}

main();
