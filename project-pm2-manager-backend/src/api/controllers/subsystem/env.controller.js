const asyncHandler = require('../../../utils/asyncHandler');
const EnvironmentVariableRepository = require('../../../core/repositories/EnvironmentVariableRepository');
const EcosystemService = require('../../../core/services/EcosystemService');
const ApiError = require('../../../utils/ApiError');

class SubSysEnvController {
  getEnvVars = asyncHandler(async (req, res) => {
    const envVars = await EnvironmentVariableRepository.findBySubSystem(req.params.id);
    res.status(200).json({ success: true, data: envVars });
  });

  updateEnvVars = asyncHandler(async (req, res) => {
    const variables = req.body;
    if (!Array.isArray(variables)) {
      throw ApiError.badRequest('Request body must be an array of {key, value} objects.');
    }

    const updatedVars = await EnvironmentVariableRepository.bulkUpdate(req.params.id, variables);
    res.status(200).json({ success: true, data: updatedVars });
  });

  generateEnvFile = asyncHandler(async (req, res) => {
    const generatedPath = await EcosystemService.generateEnvFile(req.params.id);
    res.status(200).json({ 
      success: true, 
      message: `Arquivo .env gerado/atualizado com sucesso em: ${generatedPath}` 
    });
  });
}

module.exports = new SubSysEnvController();