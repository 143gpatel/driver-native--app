const express = require('express');
const { getActiveTrip, handleTripAction, updateTripStatus } = require('../controllers/tripController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getActiveTrip);
router.post('/', handleTripAction);
router.patch('/', updateTripStatus);

module.exports = router;
