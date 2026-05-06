const db = require('../config/db');

// @desc    Get attendance for a trip
// @route   GET /api/driver/attendance?tripId=...
// @access  Private
const getAttendance = async (req, res, next) => {
  try {
    const { tripId } = req.query;

    if (!tripId) {
      return res.status(400).json({ message: "Trip ID is required." });
    }

    const [students] = await db.execute(
      `SELECT s.id as student_id, s.full_name, rs.stop_name, rs.id as stop_id,
              ba.pickup_status, ba.drop_status, ba.pickup_time, ba.drop_time
       FROM trips t
       JOIN student_route_assignment sra ON t.route_id = sra.route_id
       JOIN student s ON sra.student_id = s.id
       JOIN route_stops rs ON sra.stop_id = rs.id
       LEFT JOIN bus_attendance ba ON ba.student_id = s.id 
            AND ba.trip_id IN (SELECT id FROM trips WHERE trip_date = (SELECT trip_date FROM trips WHERE id = ?) AND route_id = (SELECT route_id FROM trips WHERE id = ?))
       WHERE t.id = ?`,
      [tripId, tripId, tripId]
    );

    res.json({ students });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark attendance for a student
// @route   POST /api/driver/attendance
// @access  Private
const markAttendance = async (req, res, next) => {
  try {
    const { trip_id, student_id, stop_id, type, status } = req.body;

    if (!trip_id || !student_id || !stop_id || !type) {
      return res.status(400).json({ message: "Trip ID, Student ID, Stop ID, and type are required." });
    }

    const field = type === "pickup" ? "pickup_status" : "drop_status";
    const timeField = type === "pickup" ? "pickup_time" : "drop_time";

    // 1. Find if an attendance record already exists
    const [existingAttendance] = await db.execute(
      `SELECT ba.id FROM bus_attendance ba
       JOIN trips t ON ba.trip_id = t.id
       WHERE ba.student_id = ? 
         AND t.trip_date = (SELECT trip_date FROM trips WHERE id = ?)
         AND t.route_id = (SELECT route_id FROM trips WHERE id = ?)
       LIMIT 1`,
      [student_id, trip_id, trip_id]
    );

    if (existingAttendance.length > 0) {
      // 2. Update existing record
      await db.execute(
        `UPDATE bus_attendance SET ${field} = ?, ${timeField} = CURRENT_TIMESTAMP WHERE id = ?`,
        [status, existingAttendance[0].id]
      );
    } else {
      // 3. Insert new record
      await db.execute(
        `INSERT INTO bus_attendance (trip_id, student_id, stop_id, ${field}, ${timeField})
         VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [trip_id, student_id, stop_id, status]
      );
    }

    res.json({ success: true, message: "Attendance updated." });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAttendance,
  markAttendance
};
