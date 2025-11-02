const express = require('express');
const DashboardController = require('../controllers/DashboardController');
const router = express.Router();

router.get('/status', DashboardController.getStatus);

// Bulk control routes
router.post('/control/start-all', DashboardController.startAll);
router.post('/control/stop-all', DashboardController.stopAll);
router.post('/control/restart-all', DashboardController.restartAll);

// --- Novas Rotas ---
router.get('/network', DashboardController.getNetworkInfo);
router.post('/generate-secret', DashboardController.generateSecret);

module.exports = router;