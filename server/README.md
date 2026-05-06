# Driver Mobile API Service

Standalone Node.js Express backend for the Bus Management Driver Mobile App.

## 🚀 Features

- RESTful API structure (MVC)
- JWT Authentication
- Connection pooling for MySQL
- Security middleware (Helmet, CORS)
- Logging (Morgan)
- Centralized error handling

## 🛠️ Tech Stack

- **Node.js**
- **Express.js**
- **MySQL** (via `mysql2`)
- **JWT** (JSON Web Tokens)

## 📁 Project Structure

```
driver-api/
├── config/         # Database and other configurations
├── controllers/    # Request handlers
├── middleware/     # Custom middleware (auth, errors, etc.)
├── models/         # Database models/helpers
├── routes/         # API routes
├── utils/          # Utility functions
├── .env            # Environment variables
├── app.js          # Express app configuration
├── server.js       # Entry point
└── package.json    # Dependencies and scripts
```

## ⚙️ Setup Instructions

1. **Clone/Move the project** to your desired location.
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure Environment Variables**:
   Update the `.env` file with your database credentials and JWT secret.
   ```env
   PORT=3001
   DB_HOST=192.168.0.19
   DB_USER=localuser
   DB_PASSWORD=123456
   DB_NAME=conceptschool
   JWT_SECRET=your_jwt_secret_key_here
   ```
4. **Run the server**:
   - For development: `npm run dev`
   - For production: `npm start`

## 📡 API Endpoints

### Authentication
- `POST /api/auth/login` - Login and get token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user info

### Driver
- `GET /api/driver/dashboard` - Get driver dashboard data
- `GET /api/driver/profile` - Get driver profile

### Routes
- `GET /api/routes` - Get all active routes
- `GET /api/routes/:id` - Get route details and stops

### Vehicles
- `GET /api/vehicles` - Get all vehicles
- `GET /api/vehicles/:id/health` - Get vehicle health status

## 📱 Mobile Integration

The mobile app can connect using:
`http://192.168.0.19:3001/api/...`

---
Built by Antigravity AI
