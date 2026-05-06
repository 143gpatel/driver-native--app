const express = require('express');
const { getVehicles, getVehicleHealth } = require('../controllers/vehicleController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getVehicles);
router.get('/:id/health', getVehicleHealth);

module.exports = router;
