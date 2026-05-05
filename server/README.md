# Bus Management System - Backend API

This is the backend API for the Bus Management mobile application.

## Technologies
- Node.js
- Express
- PostgreSQL (Neon)
- JWT Authentication
- Bcrypt Hashing

## Getting Started

1. **Install Dependencies**:
   ```bash
   cd server
   npm install
   ```

2. **Configure Environment Variables**:
   Create a `.env` file in the `server` directory:
   ```env
   PORT=5000
   DATABASE_URL=your_neon_database_url
   JWT_SECRET=your_jwt_secret
   ```

3. **Run the Server**:
   ```bash
   node index.js
   ```

## API Endpoints

### Auth
- `POST /api/auth/login`: Authenticate a user and return a JWT token.
  - Body: `{ "username": "...", "password": "..." }`
- `GET /api/auth/profile`: Get current user info (requires Bearer token).

## Database Schema
The server uses a `users` table:
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  full_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
