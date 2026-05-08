const Driver = require('../models/Driver');
const db = require('../config/db');

// @desc    Get driver dashboard data
// @route   GET /api/driver/dashboard
// @access  Private
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const schoolId = req.user.school_id;

    // 1. Get Driver Info
    const driver = await Driver.findByUserId(userId, schoolId);

    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    // 2. Get Assigned Routes
    const [routes] = await db.execute(
      `SELECT 
          r.id, 
          r.route_name as label,
          r.route_code,
          r.bus_id,
          v.vehicle_number as bus_label,
          (SELECT COUNT(*) FROM route_stops rs WHERE rs.route_id = r.id AND rs.deleted_at IS NULL) as totalStops,
          (SELECT COUNT(*) FROM student_route_assignment sra WHERE sra.route_id = r.id AND sra.status = 1) as totalStudents
       FROM routes r
       LEFT JOIN school_vehicles v ON v.id = r.bus_id
       WHERE r.driver_id = ? AND r.school_id = ? AND r.status = 'active'
       LIMIT 1`,
      [driver.id, schoolId]
    );

    let route = null;
    let activeTrip = null;
    let pickedStudentsCount = 0;
    let absentStudentsCount = 0;

    if (routes.length > 0) {
      route = routes[0];

      // Fetch stops with student counts
      const [stops] = await db.execute(
        `SELECT rs.id, rs.stop_name as stopName, rs.pickup_time as eta, rs.latitude, rs.longitude 
         FROM route_stops rs 
         WHERE rs.route_id = ? AND rs.deleted_at IS NULL 
         ORDER BY rs.stop_order ASC`,
        [route.id]
      );

      // 3. Get Active Trip for today
      const [tripRows] = await db.execute(
        `SELECT id, status, trip_type, route_status FROM trips 
         WHERE route_id = ? AND trip_date = CURDATE() AND status != 'completed' 
         ORDER BY id DESC LIMIT 1`,
        [route.id]
      );
      activeTrip = tripRows[0] || null;

      if (activeTrip) {
        const field = activeTrip.trip_type === 'drop' ? 'drop_status' : 'pickup_status';
        const [attendance] = await db.execute(
          `SELECT 
            COUNT(CASE WHEN ${field} = 1 THEN 1 END) as present,
            COUNT(CASE WHEN ${field} = 0 THEN 1 END) as absent
           FROM bus_attendance 
           WHERE trip_id IN (SELECT id FROM trips WHERE trip_date = CURDATE() AND route_id = ?)`,
          [route.id]
        );
        pickedStudentsCount = attendance[0].present || 0;
        absentStudentsCount = attendance[0].absent || 0;
      }

      // Fetch students for each stop
      for (let stop of stops) {
        const [students] = await db.execute(
          `SELECT 
            s.id, 
            MAX(s.full_name) as name, 
            MAX(st.name) as standard_name, 
            MAX(s.section) as section,
            MAX(s.photo_url) as photo_url,
            MAX(s.phone_no) as phone_no,
            MAX(pg.name) as parent_name,
            MAX(COALESCE(s.parent_phone_no, pg.phone_number)) as parent_phone_no,
            MAX(ba.pickup_status) as pickup_status,
            MAX(ba.drop_status) as drop_status
           FROM student_route_assignment sra
           JOIN student s ON s.id = sra.student_id
           LEFT JOIN parentguardian pg ON pg.student_id = s.id
           LEFT JOIN standard st ON st.id = s.standard_id
           LEFT JOIN bus_attendance ba ON ba.student_id = s.id 
                AND ba.trip_id IN (SELECT id FROM trips WHERE trip_date = CURDATE() AND route_id = sra.route_id)
           WHERE sra.route_id = ? AND sra.stop_id = ? AND sra.status = 1
           GROUP BY s.id`,
          [route.id, stop.id]
        );

        const statusField = activeTrip?.trip_type === 'drop' ? 'drop_status' : 'pickup_status';
        stop.students = students.map(std => ({
          ...std,
          class: `${std.standard_name || ''} ${std.section || ''}`.trim() || '---',
          attendance: std[statusField] === 1 ? 'present' : (std[statusField] === 0 && std[statusField] !== null ? 'absent' : 'pending')
        }));
      }
      route.stops = stops;
    }

    res.json({
      driver: {
        ...driver,
        busLabel: route?.bus_label || '---'
      },
      route,
      activeTrip,
      pickedStudentsCount,
      absentStudentsCount,
      summary: {
        totalTrips: driver.total_trips,
        totalDistance: driver.total_distance,
        safetyScore: driver.safety_score
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get driver profile
// @route   GET /api/driver/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const schoolId = req.user.school_id;

    const driver = await Driver.findByUserId(userId, schoolId);

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    res.json(driver);
  } catch (error) {
    next(error);
  }
};

// @desc    Update driver profile
// @route   PUT /api/driver/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const schoolId = req.user.school_id;
    const updateData = { ...req.body };

    if (req.file) {
      updateData.photo_url = `/uploads/${req.file.filename}`;
    }

    const result = await Driver.update(userId, schoolId, updateData);

    if (!result) {
      return res.status(400).json({ message: 'No valid fields provided for update' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Return the updated profile
    const updatedDriver = await Driver.findByUserId(userId, schoolId);
    res.json(updatedDriver);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getProfile,
  updateProfile
};
