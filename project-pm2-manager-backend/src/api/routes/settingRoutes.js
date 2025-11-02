const express = require('express');
const SettingController = require('../controllers/SettingController');
const { isAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/workspace', SettingController.getWorkspace);
router.post('/workspace', isAdmin, SettingController.setWorkspace);

module.exports = router;