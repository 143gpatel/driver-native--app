const db = require('./config/db');

async function listDrivers() {
  try {
    const [drivers] = await db.execute('SELECT * FROM school_drivers');
    console.log(JSON.stringify(drivers, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

listDrivers();
