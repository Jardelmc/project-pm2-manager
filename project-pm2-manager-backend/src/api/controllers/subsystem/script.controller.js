const asyncHandler = require('../../../utils/asyncHandler');
const ScriptService = require('../../../core/services/ScriptService');
const ApiError = require('../../../utils/ApiError');

class SubSysScriptController {
  getAvailableScripts = asyncHandler(async (req, res) => {
    const scripts = await ScriptService.getScripts(req.params.id);
    res.status(200).json({ success: true, data: scripts });
  });

  // executeScript method removed
}

module.exports = new SubSysScriptController();