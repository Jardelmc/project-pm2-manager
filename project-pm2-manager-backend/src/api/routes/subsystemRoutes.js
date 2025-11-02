const express = require('express');
const SubSystemController = require('../controllers/SubSystemController');

const router = express.Router();

router.post('/bulk-create', SubSystemController.bulkCreate);
router.get('/:id', SubSystemController.getById);

// Deploy
router.post('/:id/deploy', SubSystemController.startDeploy);

// PM2
router.get('/:id/status', SubSystemController.getPM2Status);
router.post('/:id/pm2-action', SubSystemController.controlPM2);

// Env
router.get('/:id/env', SubSystemController.getEnvVars);
router.put('/:id/env', SubSystemController.updateEnvVars);
router.post('/:id/env/generate-file', SubSystemController.generateEnvFile);

// Logs
router.get('/:id/logs', SubSystemController.getLogs);
router.get('/:id/logs/download', SubSystemController.downloadLogs);
router.post('/:id/logs/clear-current', SubSystemController.clearCurrentLogFile);
router.post('/:id/logs/clear-rotated', SubSystemController.clearRotatedLogs);

// Scripts (GET only)
router.get('/:id/scripts', SubSystemController.getAvailableScripts);
// router.post('/:id/scripts/run', SubSystemController.executeScript); // Removed

module.exports = router;