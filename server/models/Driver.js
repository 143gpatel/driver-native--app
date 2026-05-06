const db = require('../config/db');

class Driver {
  static async findByUserId(userId, schoolId) {
    const [rows] = await db.execute(
      `SELECT id, full_name, email, phone, photo_url, assigned_vehicle, license_number, license_expiry_date, 
              blood_group, emergency_contact, address, aadhar_card_number, safety_score, punctuality_score, 
              total_trips, total_distance
       FROM school_drivers
       WHERE school_id = ? AND user_id = ?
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
}

module.exports = Driver;
