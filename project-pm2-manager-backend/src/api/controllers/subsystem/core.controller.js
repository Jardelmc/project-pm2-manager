const asyncHandler = require('../../../utils/asyncHandler');
const SubSystemSercice = require('../../../core/services/SubSystemSercice');
const SubSystemRepository = require('../../../core/repositories/SubSystemRepository');
const ApiError = require('../../../utils/ApiError');

class SubSysCoreController {
  bulkCreate = asyncHandler(async (req, res) => {
    const { applicationId, systems, tempPath } = req.body;

    if (!applicationId || !Array.isArray(systems) || !tempPath) {
      throw ApiError.badRequest('Missing required fields: applicationId (string), systems (array), or tempPath (string).');
    }

    const createdSubSystems = await SubSystemSercice.createSubSystems(applicationId, systems, tempPath);

    res.status(201).json({ success: true, data: createdSubSystems });
  });

  getById = asyncHandler(async (req, res) => {
    const subSystem = await SubSystemRepository.findById(req.params.id);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found');
    }
    res.status(200).json({ success: true, data: subSystem });
  });
}

module.exports = new SubSysCoreController();