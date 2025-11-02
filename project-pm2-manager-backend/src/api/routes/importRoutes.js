const express = require('express');
const ImportController = require('../controllers/ImportController');
const uploadMiddleware = require('../middlewares/uploadMiddleware');
const router = express.Router();

router.post('/analyze-git', ImportController.analyzeGit);
router.post('/analyze-zip', uploadMiddleware.single('file'), ImportController.analyzeZip);

module.exports = router;