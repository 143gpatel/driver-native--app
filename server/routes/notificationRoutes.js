const express = require('express');
const { getNotifications, markRead, emitNotification, sendPushNotification } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Internal/Webhook endpoint for bus-management to trigger socket events
router.post('/emit', emitNotification);

// Send push notification endpoint
router.post('/send-notification', sendPushNotification);

router.use(protect);

router.get('/', getNotifications);
router.patch('/', markRead);

module.exports = router;
