const db = require('../config/db');
const { sendNotification } = require('./pushNotificationService');

/**
 * Sends a notification to all admins of a school
 * @param {number} schoolId - The ID of the school
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {object} data - Extra data for push notification
 */
const notifySchoolAdmins = async (schoolId, title, message, data = {}) => {
  try {
    // 1. Get all school admins for this school
    const [admins] = await db.execute(
      "SELECT id FROM user WHERE school_id = ? AND role IN ('school_admin', 'school-admin', 'admin') AND is_active = 1",
      [schoolId]
    );

    if (admins.length === 0) {
      console.log(`No admins found for school ${schoolId}`);
      return;
    }

    const adminIds = admins.map(admin => admin.id);

    // 2. Insert into school_admin_notifications for each admin
    // This table is used by the bus-management (school admin) project
    const now = new Date();
    const notificationValues = adminIds.map(id => [id, schoolId, title, message, 'info', 0, now]);
    
    if (notificationValues.length > 0) {
      const [insertResult] = await db.query(
        "INSERT INTO school_admin_notifications (admin_id, school_id, title, message, type, is_read, created_at) VALUES ?",
        [notificationValues]
      );

      // 3. Trigger real-time socket notification via bus-management internal API
      const internalToken = process.env.INTERNAL_API_TOKEN || 'bus_mgmt_to_edvance_prime_secret_2024';
      const busMgmtUrl = process.env.BUS_MGMT_URL || 'http://localhost:3000';
      const emitUrl = `${busMgmtUrl}/api/internal/emit-admin-notification`;

      for (const adminId of adminIds) {
        try {
          // We don't have the last insert id per user easily here without more queries, 
          // but we can pass a dummy ID or just enough data for the toast/socket.
          // The socket payload should match the SchoolAdminNotification type in Next.js
          fetch(emitUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${internalToken}`
            },
            body: JSON.stringify({
              userId: adminId,
              notification: {
                id: Date.now() + Math.random(), // Unique temporary ID for the client
                title,
                msg: message,
                type: 'info',
                is_read: 0,
                created_at: now.toISOString(),
                transient: false
              }
            })
          }).catch(err => console.error(`[Webhook] Failed to notify admin ${adminId}:`, err.message));
        } catch (emitErr) {
          console.error(`Error calling emit webhook for admin ${adminId}:`, emitErr);
        }
      }
    }

    // 4. Get device tokens for these admins and send push notifications
    const [tokens] = await db.query(
      "SELECT token FROM device_tokens WHERE user_id IN (?) AND is_active = 1",
      [adminIds]
    );

    if (tokens.length > 0) {
      const uniqueTokens = [...new Set(tokens.map(t => t.token))];
      
      // Send push notification to each unique token
      const pushPromises = uniqueTokens.map(token => 
        sendNotification(token, title, message, { ...data, schoolId })
          .catch(err => console.error(`Failed to send push to token ${token.substring(0, 10)}...:`, err.message))
      );
      
      await Promise.all(pushPromises);
    }

    console.log(`Notifications sent to ${adminIds.length} admins of school ${schoolId}`);
  } catch (error) {
    console.error('Error in notifySchoolAdmins:', error);
  }
};

module.exports = { notifySchoolAdmins };
