const db = require('../config/db');
const { getIO } = require('../config/socket');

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
    const syncField = type === "drop" ? "return_boarding_status" : null;
    const syncTimeField = type === "drop" ? "return_boarding_time" : null;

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
      if (syncField) {
        await db.execute(
          `UPDATE bus_attendance SET ${field} = ?, ${timeField} = CURRENT_TIMESTAMP, ${syncField} = ?, ${syncTimeField} = CURRENT_TIMESTAMP WHERE id = ?`,
          [status, status, existingAttendance[0].id]
        );
      } else {
        await db.execute(
          `UPDATE bus_attendance SET ${field} = ?, ${timeField} = CURRENT_TIMESTAMP WHERE id = ?`,
          [status, existingAttendance[0].id]
        );
      }
    } else {
      // 3. Insert new record
      if (syncField) {
        await db.execute(
          `INSERT INTO bus_attendance (trip_id, student_id, stop_id, ${field}, ${timeField}, ${syncField}, ${syncTimeField})
           VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP)`,
          [trip_id, student_id, stop_id, status, status]
        );
      } else {
        await db.execute(
          `INSERT INTO bus_attendance (trip_id, student_id, stop_id, ${field}, ${timeField})
           VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [trip_id, student_id, stop_id, status]
        );
      }
    }


    // Emit socket event for real-time update
    try {
      const io = getIO();
      // Emit to the school room so everyone in that school gets the update
      if (req.user && req.user.school_id) {
        io.to(`school_${req.user.school_id}`).emit('attendance:update', { trip_id, student_id, status, type });
        console.log(`[Socket] Emitted attendance:update to school_${req.user.school_id}`);
      } else {
        io.emit('attendance:update', { trip_id, student_id, status, type });
      }
    } catch (err) {
      console.error('[Socket] Failed to emit attendance update:', err.message);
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
