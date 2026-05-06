const express = require('express');
const { getRoutes, getRouteById } = require('../controllers/routeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', getRoutes);
router.get('/:id', getRouteById);

module.exports = router;
