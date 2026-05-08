const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function createMaintenanceTable() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS vehicle_maintenance_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        driver_id INT NOT NULL,
        vehicle_id INT NOT NULL,
        school_id INT NOT NULL,
        issue_description TEXT NOT NULL,
        amount DECIMAL(10, 2),
        bill_image_url VARCHAR(255),
        status VARCHAR(50) DEFAULT 'pending',
        maintenance_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `;
    await connection.execute(createTableQuery);
    console.log('Table vehicle_maintenance_logs created successfully');
  } catch (err) {
    console.error('Error creating table:', err.message);
  } finally {
    await connection.end();
  }
}

createMaintenanceTable();
