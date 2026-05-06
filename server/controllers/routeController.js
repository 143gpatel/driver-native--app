const db = require('../config/db');

// @desc    Get all routes for a school
// @route   GET /api/routes
// @access  Private
const getRoutes = async (req, res, next) => {
  try {
    const schoolId = req.user.school_id;
    const [rows] = await db.execute(
      'SELECT * FROM routes WHERE school_id = ? AND status = "active"',
      [schoolId]
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

// @desc    Get route details including stops
// @route   GET /api/routes/:id
// @access  Private
const getRouteById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const schoolId = req.user.school_id;

    const [routeRows] = await db.execute(
      'SELECT * FROM routes WHERE id = ? AND school_id = ?',
      [id, schoolId]
    );

    if (routeRows.length === 0) {
      return res.status(404).json({ message: 'Route not found' });
    }

    const [stopRows] = await db.execute(
      'SELECT * FROM route_stops WHERE route_id = ? AND deleted_at IS NULL ORDER BY stop_order ASC',
      [id]
    );

    res.json({
      ...routeRows[0],
      stops: stopRows
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRoutes,
  getRouteById
};
