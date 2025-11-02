const express = require('express');
const DeployController = require('../controllers/DeployController');
const router = express.Router();

router.get('/:id', DeployController.getDeployStatus);

module.exports = router;