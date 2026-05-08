const db = require('../config/db');

class Driver {
  static async findByUserId(userId, schoolId) {
    const [rows] = await db.execute(
      `SELECT sd.*, r.route_name, r.route_code, v.vehicle_number as bus_label
       FROM school_drivers sd
       LEFT JOIN routes r ON r.driver_id = sd.id AND r.status = 'active'
       LEFT JOIN school_vehicles v ON v.id = r.bus_id
       WHERE sd.school_id = ? AND sd.user_id = ?
       LIMIT 1`,
      [schoolId, userId]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await db.execute(
      'SELECT * FROM school_drivers WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  static async update(userId, schoolId, data) {
    const fields = [];
    const values = [];

    // Map allowed fields
    const allowedFields = ['full_name', 'phone', 'email', 'address', 'blood_group', 'emergency_contact', 'photo_url'];

    for (const key of allowedFields) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }

    if (fields.length === 0) return null;

    values.push(schoolId, userId);

    const [result] = await db.execute(
      `UPDATE school_drivers SET ${fields.join(', ')} WHERE school_id = ? AND user_id = ?`,
      values
    );

    return result;
  }
}

module.exports = Driver;
