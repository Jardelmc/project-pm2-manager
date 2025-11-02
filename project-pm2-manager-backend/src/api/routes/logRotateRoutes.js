const express = require('express');
const LogRotateController = require('../controllers/LogRotateController');

const router = express.Router();

router.get('/', LogRotateController.getStatus);
router.post('/install', LogRotateController.install);
router.put('/config', LogRotateController.updateConfig);

module.exports = router;