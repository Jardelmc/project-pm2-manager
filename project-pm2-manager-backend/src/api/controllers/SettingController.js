const asyncHandler = require('../../utils/asyncHandler');
const SettingService = require('../../core/services/SettingService');
const ApiError = require('../../utils/ApiError');

class SettingController {
  getWorkspace = asyncHandler(async (req, res) => {
    const setting = await SettingService.getSetting('WORKING_DIRECTORY');
    res.status(200).json({ success: true, data: setting });
  });

  setWorkspace = asyncHandler(async (req, res) => {
    const { path } = req.body;

    if (!path || typeof path !== 'string') {
      throw ApiError.badRequest('A valid string "path" is required.');
    }

    const setting = await SettingService.setSetting('WORKING_DIRECTORY', path);
    res.status(200).json({ success: true, data: setting });
  });
}

module.exports = new SettingController();