const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function updateDefaults() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    console.log('Altering bus_attendance table columns...');
    
    // Modify pickup_status and drop_status to default to NULL
    await connection.execute(`
      ALTER TABLE bus_attendance 
      MODIFY COLUMN pickup_status tinyint DEFAULT NULL COMMENT '1:PICKED, 2:NOT_BOARDED, 3:ABSENT'
    `);
    console.log('- pickup_status altered to default to NULL');

    await connection.execute(`
      ALTER TABLE bus_attendance 
      MODIFY COLUMN drop_status tinyint DEFAULT NULL COMMENT '1:DROPPED, 2:NOT_BOARDED, 3:ABSENT'
    `);
    console.log('- drop_status altered to default to NULL');

    // Clean up existing records
    console.log('Cleaning up existing records...');
    
    const [resultDrop] = await connection.execute(`
      UPDATE bus_attendance 
      SET drop_status = NULL 
      WHERE drop_time IS NULL AND drop_status = 0
    `);
    console.log(`- Updated ${resultDrop.affectedRows} records setting drop_status to NULL (where drop_time is NULL)`);

    const [resultPickup] = await connection.execute(`
      UPDATE bus_attendance 
      SET pickup_status = NULL 
      WHERE pickup_time IS NULL AND pickup_status = 0
    `);
    console.log(`- Updated ${resultPickup.affectedRows} records setting pickup_status to NULL (where pickup_time is NULL)`);

    console.log('Database update completed successfully!');
  } catch (err) {
    console.error('Error during database update:', err.message);
  } finally {
    await connection.end();
  }
}

updateDefaults();
