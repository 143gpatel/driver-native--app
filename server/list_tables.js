const db = require('./config/db');

async function listTables() {
  try {
    const [tables] = await db.execute('SHOW TABLES');
    console.log(JSON.stringify(tables, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

listTables();
