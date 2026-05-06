const db = require('../config/db');
const { sendNotification } = require('../services/pushNotificationService');


// @desc    Get driver notifications
// @route   GET /api/driver/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const [rows] = await db.execute(
      `SELECT dn.* FROM driver_notifications dn
       JOIN school_drivers sd ON dn.driver_id = sd.id
       WHERE sd.user_id = ?
       ORDER BY dn.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, String(limit), String(offset)]
    );

    const [[{ unreadCount }]] = await db.execute(
      `SELECT COUNT(*) as unreadCount FROM driver_notifications dn
       JOIN school_drivers sd ON dn.driver_id = sd.id
       WHERE sd.user_id = ? AND dn.is_read = 0`,
      [userId]
    );

    const [[{ total }]] = await db.execute(
      `SELECT COUNT(*) as total FROM driver_notifications dn
       JOIN school_drivers sd ON dn.driver_id = sd.id
       WHERE sd.user_id = ?`,
      [userId]
    );

    res.json({
      notifications: rows,
      unreadCount,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark notification as read
// @route   PATCH /api/driver/notifications
// @access  Private
const markRead = async (req, res, next) => {
  try {
    const { id } = req.body;
    const userId = req.user.id;

    if (id === 'all') {
      await db.execute(
        `UPDATE driver_notifications dn
         JOIN school_drivers sd ON dn.driver_id = sd.id
         SET dn.is_read = 1
         WHERE sd.user_id = ?`,
        [userId]
      );
    } else {
      await db.execute(
        `UPDATE driver_notifications dn
         JOIN school_drivers sd ON dn.driver_id = sd.id
         SET dn.is_read = 1
         WHERE dn.id = ? AND sd.user_id = ?`,
        [id, userId]
      );
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

const { getIO } = require('../config/socket');

// @desc    Emit real-time notification (Webhook for bus-management)
// @route   POST /api/driver/notifications/emit
// @access  Public (Internal)
const emitNotification = async (req, res, next) => {
  try {
    const notification = req.body;
    
    if (!notification || !notification.driverId) {
      return res.status(400).json({ success: false, message: 'Invalid payload' });
    }

    try {
      const io = getIO();
      // Look up user_id for this driver to find their socket room
      const [driverRows] = await db.execute(
        `SELECT user_id FROM school_drivers WHERE id = ?`,
        [notification.driverId]
      );
      
      const userId = driverRows.length > 0 ? driverRows[0].user_id : null;
      
      if (userId) {
        io.to(`user_${userId}`).emit('driver:notification', notification);
        console.log(`[Webhook] Emitted notification to user_${userId}`);
      } else {
        console.log(`[Webhook] Could not find user_id for driver ${notification.driverId}`);
      }
    } catch (ioError) {
      console.error("[Webhook] Socket.IO not initialized or failed:", ioError);
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

const sendPushNotification = async (req, res, next) => {
  try {
    const { device_token, title, body, data } = req.body;

    if (!device_token || !title || !body) {
      return res.status(400).json({ success: false, message: 'Missing required fields: device_token, title, or body' });
    }

    const messageId = await sendNotification(device_token, title, body, data);
    res.json({ success: true, messageId });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getNotifications,
  markRead,
  emitNotification,
  sendPushNotification
};
