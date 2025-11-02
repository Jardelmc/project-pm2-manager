const ApplicationService = require('../../core/services/ApplicationService');
const BulkControlService = require('../../core/services/BulkControlService'); // Importar
const asyncHandler = require('../../utils/asyncHandler');
const ApiError = require('../../utils/ApiError');

class ApplicationController {
  create = asyncHandler(async (req, res) => {
    const appData = { ...req.body, createdBy: req.user.id };
    const application = await ApplicationService.create(appData);
    res.status(201).json({ success: true, data: application });
  });

  getAll = asyncHandler(async (req, res) => {
    const options = {
      page: req.query.page || 1,
      limit: req.query.limit || 20,
      sort: req.query.sort || { createdAt: -1 }
    };
    const result = await ApplicationService.getAll(options);
    res.status(200).json({ success: true, ...result });
  });

  getById = asyncHandler(async (req, res) => {
    const application = await ApplicationService.getById(req.params.id);
    res.status(200).json({ success: true, data: application });
  });

  update = asyncHandler(async (req, res) => {
    const application = await ApplicationService.update(req.params.id, req.body);
    res.status(200).json({ success: true, data: application });
  });

  delete = asyncHandler(async (req, res) => {
    await ApplicationService.delete(req.params.id);
    res.status(204).send();
  });

  // --- Métodos de Controle ---

  /**
   * Inicia (ou reinicia) todos os sub-sistemas de uma aplicação específica.
   */
  startAllByApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const results = await BulkControlService.restartAll({ application: id });
    res.status(200).json({ 
      success: true, 
      message: `Comando "start all" enviado para a aplicação ${id}.`,
      data: results 
    });
  });

  /**
   * Para (stop) todos os sub-sistemas de uma aplicação específica.
   */
  stopAllByApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const results = await BulkControlService.stopAll({ application: id });
    res.status(200).json({ 
      success: true, 
      message: `Comando "stop all" enviado para a aplicação ${id}.`,
      data: results 
    });
  });

  /**
   * Reinicia (restart) todos os sub-sistemas de uma aplicação específica.
   */
  restartAllByApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const results = await BulkControlService.restartAll({ application: id });
    res.status(200).json({ 
      success: true, 
      message: `Comando "restart all" enviado para a aplicação ${id}.`,
      data: results 
    });
  });

  // --- Novos Métodos de Env ---

  /**
   * Obtém todos os sub-sistemas e suas variáveis de ambiente para uma aplicação.
   */
  getAllEnvVarsByApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const data = await ApplicationService.getAllEnvVarsByApp(id);
    res.status(200).json({ success: true, data });
  });

  /**
   * Atualiza (bulk) as variáveis de ambiente para múltiplos sub-sistemas de uma aplicação.
   */
  updateAllEnvVarsByApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const payload = req.body; // Espera: [{ subSystemId, envVars: [{ key, value, is_from_example }] }]
    
    if (!Array.isArray(payload)) {
      throw ApiError.badRequest('Payload must be an array of subsystem environment configurations.');
    }

    const updatedData = await ApplicationService.updateAllEnvVarsByApp(id, payload);
    res.status(200).json({ success: true, data: updatedData });
  });
}

module.exports = new ApplicationController();