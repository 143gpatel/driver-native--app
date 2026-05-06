const express = require('express');
const { getDashboard, getProfile } = require('../controllers/driverController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes here require driver role or similar
router.use(protect);
router.use(authorize('driver', 'bus-driver', 'bus_driver', 'teacher', 'admin'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);

module.exports = router;
