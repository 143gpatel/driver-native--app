const db = require('../config/db');
const { getIO } = require('../config/socket');
const { notifySchoolAdmins } = require('../services/adminNotificationService');

// @desc    Get active trip for a route
// @route   GET /api/driver/trips?routeId=...
// @access  Private
const getActiveTrip = async (req, res, next) => {
  try {
    const { routeId } = req.query;

    if (!routeId) {
      return res.status(400).json({ message: "Route ID is required" });
    }

    const [trips] = await db.execute(
      `SELECT * FROM trips 
       WHERE route_id = ? AND trip_date = CURDATE() AND status != 'completed'
       ORDER BY created_at DESC LIMIT 1`,
      [routeId]
    );

    res.json({ trip: trips[0] || null });
  } catch (error) {
    next(error);
  }
};

// @desc    Start or finish a trip
// @route   POST /api/driver/trips
// @access  Private
const handleTripAction = async (req, res, next) => {
  try {
    const { route_id, bus_id, trip_type, school_id, action, trip_id } = req.body;
    const userId = req.user.id;

    if (action === "start") {
      // Check if already started
      const [existing] = await db.execute(
        `SELECT id FROM trips WHERE route_id = ? AND trip_date = CURDATE() AND status = 'in_progress' LIMIT 1`,
        [route_id]
      );

      if (existing.length > 0) {
        return res.json({ tripId: existing[0].id, message: "Trip already in progress" });
      }

      // Start new trip
      const [result] = await db.execute(
        `INSERT INTO trips (route_id, driver_id, bus_id, school_id, trip_date, trip_type, start_time, status)
         VALUES (?, (SELECT id FROM school_drivers WHERE user_id = ? LIMIT 1), ?, ?, CURDATE(), ?, CURRENT_TIMESTAMP, 'in_progress')`,
        [route_id, userId, bus_id, school_id, trip_type || 'pickup']
      );


      // Emit socket event
      try {
        const io = getIO();
        if (req.user && req.user.school_id) {
          io.to(`school_${req.user.school_id}`).emit('trip:update', { tripId: result.insertId, action: 'start', route_id });
        } else {
          io.emit('trip:update', { tripId: result.insertId, action: 'start', route_id });
        }
      } catch (e) {}

      // Send notification to school admins
      try {
        const [[route]] = await db.execute("SELECT route_name, route_code FROM routes WHERE id = ?", [route_id]);
        const routeDisplay = route ? `${route.route_name} (${route.route_code || 'N/A'})` : `Route #${route_id}`;
        const tripTypeDisplay = trip_type === 'drop' ? 'Evening (Drop)' : 'Morning (Pickup)';
        
        await notifySchoolAdmins(
          school_id,
          'Trip Started',
          `Driver has started the ${tripTypeDisplay} trip for ${routeDisplay}.`,
          { type: 'trip_start', route_id, tripId: result.insertId }
        );
      } catch (notifyError) {
        console.error("Failed to send admin notification:", notifyError);
      }

      return res.json({ tripId: result.insertId, message: "Trip started" });
    } else if (action === "finish") {
      const targetTripId = trip_id;
      if (!targetTripId) {
        return res.status(400).json({ message: "Trip ID is required to finish" });
      }

      await db.execute(
        `UPDATE trips SET end_time = CURRENT_TIMESTAMP, status = 'completed' WHERE id = ?`,
        [targetTripId]
      );


      // Emit socket event
      try {
        const io = getIO();
        if (req.user && req.user.school_id) {
          io.to(`school_${req.user.school_id}`).emit('trip:update', { tripId: targetTripId, action: 'finish', route_id });
        } else {
          io.emit('trip:update', { tripId: targetTripId, action: 'finish', route_id });
        }
      } catch (e) {}

      return res.json({ success: true, message: "Trip finished" });
    }

    res.status(400).json({ message: "Invalid action" });
  } catch (error) {
    next(error);
  }
};

// @desc    Update trip status (e.g., school reached)
// @route   PATCH /api/driver/trips
// @access  Private
const updateTripStatus = async (req, res, next) => {
  try {
    const { trip_id, action, status, route_id, trip_type } = req.body;

    if (action === "update_status") {
      await db.execute(
        `UPDATE trips SET route_status = ? WHERE id = ?`,
        [status, trip_id]
      );

      if (status === "school_reached") {
        await db.execute(
          `UPDATE bus_attendance ba
           JOIN trips t ON ba.trip_id = t.id
           SET ba.at_school = 1, ba.school_arrived_at = CURRENT_TIMESTAMP
           WHERE ba.trip_id = ? AND ba.pickup_status = 1`,
          [trip_id]
        );
      }


      // Emit socket event
      try {
        const io = getIO();
        if (req.user && req.user.school_id) {
          io.to(`school_${req.user.school_id}`).emit('trip:update', { tripId: trip_id, action: 'status_update', status, route_id });
        } else {
          io.emit('trip:update', { tripId: trip_id, action: 'status_update', status, route_id });
        }
      } catch (e) {}

      // Send notification if school reached
      if (status === "school_reached") {
        try {
          const [[tripInfo]] = await db.execute(
            "SELECT t.school_id, r.route_name, r.route_code FROM trips t JOIN routes r ON t.route_id = r.id WHERE t.id = ?",
            [trip_id]
          );
          
          if (tripInfo) {
            const routeDisplay = `${tripInfo.route_name} (${tripInfo.route_code || 'N/A'})`;
            await notifySchoolAdmins(
              tripInfo.school_id,
              'School Reached',
              `The bus for ${routeDisplay} has reached the school.`,
              { type: 'school_reached', route_id, tripId: trip_id }
            );
          }
        } catch (notifyError) {
          console.error("Failed to send admin notification for school arrival:", notifyError);
        }
      }

      return res.json({ success: true, message: `Status updated to ${status}` });
    }

    if (action === "load_all_return") {
      // 1. Update existing records
      await db.execute(
        `UPDATE bus_attendance ba
         JOIN trips t_existing ON ba.trip_id = t_existing.id
         JOIN trips t_current ON t_current.id = ?
         SET ba.at_school = 1, 
             ba.school_arrived_at = CURRENT_TIMESTAMP,
             ba.drop_status = 1,
             ba.drop_time = CURRENT_TIMESTAMP,
             ba.return_boarding_status = 1,
             ba.return_boarding_time = CURRENT_TIMESTAMP
         WHERE t_existing.trip_date = t_current.trip_date 
           AND t_existing.route_id = t_current.route_id`,
        [trip_id]
      );

      // 2. Insert missing records
      await db.execute(
        `INSERT INTO bus_attendance (trip_id, student_id, stop_id, at_school, school_arrived_at, drop_status, drop_time, return_boarding_status, return_boarding_time)
         SELECT ?, sra.student_id, sra.stop_id, 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP
         FROM student_route_assignment sra
         WHERE sra.route_id = ? AND sra.status = 1
           AND sra.student_id NOT IN (
             SELECT ba.student_id FROM bus_attendance ba
             JOIN trips t ON ba.trip_id = t.id
             WHERE t.trip_date = (SELECT trip_date FROM trips WHERE id = ?)
               AND t.route_id = ?
           )`,
        [trip_id, route_id, trip_id, route_id]
      );
      
      return res.json({ success: true, message: "All students loaded for return" });
    }

    if (action === "reset_all_attendance") {
      const field = trip_type === "pickup" ? "pickup_status" : "drop_status";
      const timeField = trip_type === "pickup" ? "pickup_time" : "drop_time";

      await db.execute(
        `UPDATE bus_attendance ba
         JOIN trips t_existing ON ba.trip_id = t_existing.id
         JOIN trips t_current ON t_current.id = ?
         SET ba.${field} = NULL, ba.${timeField} = NULL
         WHERE t_existing.trip_date = t_current.trip_date 
           AND t_existing.route_id = t_current.route_id`,
        [trip_id]
      );

      return res.json({ success: true, message: "Attendance reset for all students" });
    }

    res.status(400).json({ message: "Invalid action" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getActiveTrip,
  handleTripAction,
  updateTripStatus
};
