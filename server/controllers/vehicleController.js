const db = require('../config/db');

// @desc    Get all vehicles for a school
// @route   GET /api/vehicles
// @access  Private
const getVehicles = async (req, res, next) => {
  try {
    const schoolId = req.user.school_id;
    const [rows] = await db.execute(
      'SELECT * FROM school_vehicles WHERE school_id = ?',
      [schoolId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

// @desc    Get vehicle health status
// @route   GET /api/vehicles/:id/health
// @access  Private
const getVehicleHealth = async (req, res, next) => {
  try {
    const { id } = req.params;
    const schoolId = req.user.school_id;

    const [rows] = await db.execute(
      `SELECT * FROM vehicle_health_checklists 
       WHERE vehicle_id = ? 
       ORDER BY created_at DESC LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'No health record found for this vehicle' });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVehicles,
  getVehicleHealth
};
