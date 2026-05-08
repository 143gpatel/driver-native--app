const express = require('express');
const { getDashboard, getProfile, updateProfile } = require('../controllers/driverController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// All routes here require driver role or similar
router.use(protect);
router.use(authorize('driver', 'bus-driver', 'bus_driver', 'teacher', 'admin'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.put('/profile', upload.single('photo'), updateProfile);

module.exports = router;
