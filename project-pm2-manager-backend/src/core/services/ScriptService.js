const fs = require('fs').promises;
const path = require('path');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const ApiError = require('../../utils/ApiError');
const logger = require('../../config/loggerConfig');
// const { spawnProcess } = require('../../utils/processUtil'); // No longer needed

class ScriptService {
  async #getSubSystemCwd(subSystemId) {
    const subSystem = await SubSystemRepository.findById(subSystemId);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found');
    }
    const cwd = path.join(subSystem.workspace_path, subSystem.repo_path || '.');
    return cwd;
  }

  async #readPackageJson(cwd) {
    const pkgPath = path.join(cwd, 'package.json');
    try {
      const pkgContent = await fs.readFile(pkgPath, 'utf8');
      return JSON.parse(pkgContent);
    } catch (error) {
      logger.warn(`Could not read package.json at ${pkgPath}`, { error: error.message });
      throw ApiError.notFound('package.json not found in the subsystem directory.');
    }
  }

  async getScripts(subSystemId) {
    const cwd = await this.#getSubSystemCwd(subSystemId);
    const pkgJson = await this.#readPackageJson(cwd);
    if (!pkgJson.scripts) {
      return [];
    }
    return Object.keys(pkgJson.scripts);
  }

  // runScript method removed, will be handled by WebSocket
}

module.exports = new ScriptService();