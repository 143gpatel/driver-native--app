const db = require('../config/db');

class User {
  static async findByUsername(username) {
    const [rows] = await db.execute(
      'SELECT id, username, email, password, role, school_id, name, is_active FROM user WHERE username = ? OR email = ? LIMIT 1',
      [username, username]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await db.execute(
      'SELECT id, username, email, role, school_id, name, is_active FROM user WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  static async updateLastLogin(id) {
    await db.execute(
      'UPDATE user SET last_login_at = NOW(), login_count = COALESCE(login_count, 0) + 1 WHERE id = ?',
      [id]
    );
  }
}

module.exports = User;
