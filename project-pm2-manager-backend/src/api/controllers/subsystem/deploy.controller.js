const asyncHandler = require('../../../utils/asyncHandler');
const DeployService = require('../../../core/services/DeployService');
const ApiError = require('../../../utils/ApiError');

class SubSysDeployController {
  startDeploy = asyncHandler(async (req, res) => {
    const { pullChanges = true } = req.body;
    
    const newDeploy = await DeployService.createNewDeploy(req.params.id, req.user.id, pullChanges);
    res.status(201).json({ success: true, data: newDeploy });
  });
}

module.exports = new SubSysDeployController();