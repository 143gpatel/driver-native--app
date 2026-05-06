const express = require('express');
const { sendAlert } = require('../controllers/alertController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', sendAlert);

module.exports = router;
