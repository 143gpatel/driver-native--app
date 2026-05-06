const express = require('express');
const { getAttendance, markAttendance } = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getAttendance);
router.post('/', markAttendance);

module.exports = router;
