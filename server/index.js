const express = require('express');
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection
const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT
};

let pool;

async function connectDB() {
  try {
    pool = mysql.createPool(dbConfig);
    console.log(`Connected to Local MySQL Database: ${process.env.DB_NAME}`);
    
    // Create users table if it doesn't exist (for the demo/bus management)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        full_name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Check if demo users exist, if not insert them
    const [rows] = await pool.query('SELECT * FROM users WHERE username IN ("demo_school", "demo_driver")');
    if (rows.length === 0) {
      const hashedPassword = await bcrypt.hash('demo123', 10);
      await pool.query('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)', 
        ['demo_school', hashedPassword, 'admin', 'Demo School Admin']);
      await pool.query('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)', 
        ['demo_driver', hashedPassword, 'driver', 'Demo Driver']);
      console.log('Demo users created in MySQL');
    }

  } catch (error) {
    console.error('MySQL Connection Error:', error);
    process.exit(1);
  }
}

connectDB();

// Routes
app.get('/', (req, res) => {
  res.send('Bus Management MySQL API is running');
});

// Login Route
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        full_name: user.full_name
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Protected Route Example
app.get('/api/auth/profile', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    res.json(user);
  });
});

app.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const networkInterfaces = os.networkInterfaces();
  let localIp = 'localhost';
  
  for (const interfaceName in networkInterfaces) {
    for (const iface of networkInterfaces[interfaceName]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        localIp = iface.address;
      }
    }
  }
  
  console.log(`Server running on port ${PORT}`);
  console.log(`Local Network URL: http://${localIp}:${PORT}`);
});
