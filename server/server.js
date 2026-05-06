const app = require('./app');
const os = require('os');
const http = require('http');
const { initSocket } = require('./config/socket');

const PORT = process.env.PORT || 3001;

const server = http.createServer(app);
const io = initSocket(server);

server.listen(PORT, '0.0.0.0', () => {
  const interfaces = os.networkInterfaces();
  let ipAddress = 'localhost';
  
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ipAddress = iface.address;
      }
    }
  }

  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode`);
  console.log(`📡 Local: http://localhost:${PORT}`);
  console.log(`🌐 Network: http://${ipAddress}:${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
