const db = require('../config/db');

// @desc    Send an alert
// @route   POST /api/driver/alerts
// @access  Private
const sendAlert = async (req, res, next) => {
  try {
    const { type, message, routeId, tripId } = req.body;
    const userId = req.user.id;
    const schoolId = req.user.school_id;

    // Save alert to database
    const [result] = await db.execute(
      `INSERT INTO driver_alerts (driver_id, school_id, route_id, trip_id, alert_type, message, created_at)
       VALUES ((SELECT id FROM school_drivers WHERE user_id = ? LIMIT 1), ?, ?, ?, ?, ?, NOW())`,
      [userId, schoolId, routeId, tripId || null, type, message]
    );

    res.json({ success: true, alertId: result.insertId });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendAlert
};
