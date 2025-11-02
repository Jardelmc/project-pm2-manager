const express = require('express');
const ApplicationController = require('../controllers/ApplicationController');
const { isAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.route('/')
  .post(ApplicationController.create)
  .get(ApplicationController.getAll);

router.route('/:id')
  .get(ApplicationController.getById)
  .put(ApplicationController.update)
  .delete(isAdmin, ApplicationController.delete);

// --- Rotas de Controle ---
router.post('/:id/control/start-all', ApplicationController.startAllByApp);
router.post('/:id/control/stop-all', ApplicationController.stopAllByApp);
router.post('/:id/control/restart-all', ApplicationController.restartAllByApp);

// --- Rotas de Env Centralizadas ---
router.get('/:id/env', ApplicationController.getAllEnvVarsByApp);
router.put('/:id/env', ApplicationController.updateAllEnvVarsByApp);


module.exports = router;