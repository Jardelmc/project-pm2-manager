const express = require('express');
const StartupController = require('../controllers/StartupController');
const { isAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

// All startup routes require admin
router.use(isAdmin);

router.get('/status', StartupController.getStartupStatus);
router.post('/save', StartupController.runSave);
router.post('/unstartup', StartupController.runUnstartup);

// pm2-installer routes
router.post('/installer/download', StartupController.downloadInstaller);
router.post('/installer/action', StartupController.runInstallerAction);


module.exports = router;