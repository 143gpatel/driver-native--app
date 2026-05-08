const db = require('../config/db');

// @desc    Report vehicle maintenance issue
// @route   POST /api/maintenance
// @access  Private
const reportMaintenance = async (req, res, next) => {
  try {
    const { vehicle_id, issue_description, amount, maintenance_date } = req.body;
    const driver_id = req.user.id;
    const school_id = req.user.school_id;

    let bill_image_url = null;
    if (req.file) {
      bill_image_url = `/uploads/${req.file.filename}`;
    }

    const [result] = await db.execute(
      `INSERT INTO vehicle_maintenance_logs 
       (driver_id, vehicle_id, school_id, issue_description, amount, bill_image_url, maintenance_date) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [driver_id, vehicle_id, school_id, issue_description, amount || 0, bill_image_url, maintenance_date || new Date()]
    );

    res.status(201).json({
      success: true,
      message: 'Maintenance issue reported successfully',
      data: {
        id: result.insertId,
        vehicle_id,
        issue_description,
        amount,
        bill_image_url
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get maintenance logs for a driver/vehicle
// @route   GET /api/maintenance
// @access  Private
const getMaintenanceLogs = async (req, res, next) => {
  try {
    const school_id = req.user.school_id;
    const driver_id = req.user.id;

    const [rows] = await db.execute(
      `SELECT m.*, v.vehicle_number 
       FROM vehicle_maintenance_logs m
       LEFT JOIN school_vehicles v ON m.vehicle_id = v.id
       WHERE m.school_id = ? AND m.driver_id = ?
       ORDER BY m.created_at DESC`,
      [school_id, driver_id]
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  reportMaintenance,
  getMaintenanceLogs
};
