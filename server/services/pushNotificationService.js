const admin = require('../config/firebaseAdmin');

/**
 * Sends a push notification with retry logic.
 * @param {string} deviceToken - FCM Device Token
 * @param {string} title - Notification Title
 * @param {string} body - Notification Body
 * @param {object} data - Custom Payload (e.g., { type: 'chat', id: '123' })
 * @param {number} retries - Number of retry attempts (default: 3)
 */
const sendNotification = async (deviceToken, title, body, data = {}, retries = 3) => {
  if (!deviceToken) {
    throw new Error('Device token is required');
  }

  // FCM expects all data values to be strings
  const stringifiedData = Object.keys(data).reduce((acc, key) => {
    acc[key] = String(data[key]);
    return acc;
  }, {});

  // Add title and body to data for local display
  stringifiedData.title = title;
  stringifiedData.body = body;

  const message = {
    token: deviceToken,
    // REMOVED 'notification' block to force a data-only payload. 
    // This ensures React Native's setBackgroundMessageHandler always fires.
    data: stringifiedData,
    // Android specific config
    android: {
      priority: 'high',
      notification: {
        sound: 'default',
        channelId: 'default_channel_id',
      },
    },
    // iOS specific config
    apns: {
      payload: {
        aps: {
          sound: 'default',
          contentAvailable: true,
        },
      },
    },
  };

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await admin.messaging().send(message);
      console.log(`Notification sent successfully to ${deviceToken} (Attempt ${attempt}):`, response);
      return response;
    } catch (error) {
      console.error(`Failed to send notification (Attempt ${attempt}/${retries}):`, error.message);
      
      // Check for unrecoverable errors (e.g., token unregistered)
      if (
        error.code === 'messaging/invalid-registration-token' ||
        error.code === 'messaging/registration-token-not-registered'
      ) {
        console.warn('Device token is invalid or unregistered. You should remove it from your database.');
        throw new Error('Invalid or unregistered token');
      }

      if (attempt === retries) {
        throw new Error(`Failed to send notification after ${retries} attempts.`);
      }

      // Exponential backoff
      const delay = Math.pow(2, attempt) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

module.exports = { sendNotification };
