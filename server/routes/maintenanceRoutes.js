const express = require('express');
const { reportMaintenance, getMaintenanceLogs } = require('../controllers/maintenanceController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.post('/', upload.single('bill'), reportMaintenance);
router.get('/', getMaintenanceLogs);

module.exports = router;
