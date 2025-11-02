const express = require('express');
const GitController = require('../controllers/GitController');

const router = express.Router();

router.get('/:id/status', GitController.getStatus);
router.post('/:id/pull', GitController.pullChanges);
router.post('/:id/stash', GitController.stashChanges);

module.exports = router;