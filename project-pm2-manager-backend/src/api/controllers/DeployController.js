const asyncHandler = require('../../utils/asyncHandler');
const DeployRepository = require('../../core/repositories/DeployRepository');
const ApiError = require('../../utils/ApiError');

class DeployController {
  getDeployStatus = asyncHandler(async (req, res) => {
    const deploy = await DeployRepository.findById(req.params.id);
    if (!deploy) {
      throw ApiError.notFound('Deploy record not found');
    }
    res.status(200).json({ success: true, data: deploy });
  });
}

module.exports = new DeployController();