const SettingRepository = require('../repositories/SettingRepository');
const ApiError = require('../../utils/ApiError');
const path = require('path');

class SettingService {
  async getSetting(key) {
    return SettingRepository.findByKey(key);
  }

  async setSetting(key, value) {
    if (typeof value !== 'string') {
      throw ApiError.badRequest('Setting value must be a string.');
    }
    return SettingRepository.set(key, value);
  }

  async getWorkspacePath() {
    const setting = await this.getSetting('WORKING_DIRECTORY');
    if (!setting || !setting.value) {
      throw ApiError.notFound('Working directory (WORKING_DIRECTORY) is not set.');
    }
    return setting.value;
  }

  async getToolsPath(toolName) {
    const workspacePath = await this.getWorkspacePath();
    if (!toolName) {
      return path.join(workspacePath, '_tools');
    }
    return path.join(workspacePath, '_tools', toolName);
  }
}

module.exports = new SettingService();