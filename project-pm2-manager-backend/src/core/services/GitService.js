const simpleGit = require('simple-git');
const fse = require('fs-extra');
const path = require('path');
const logger = require('../../config/loggerConfig');
const ApiError = require('../../utils/ApiError');
const ApplicationRepository = require('../repositories/ApplicationRepository');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const EnvironmentVariableRepository = require('../repositories/EnvironmentVariableRepository');
const EnvScanService = require('./EnvScanService');

class GitService {
  
  /**
   * Helper to get the shared workspace path for a Git-based application.
   * @param {string} applicationId 
   * @returns {Promise<string>} The absolute workspace path
   */
  async #getAppWorkspace(applicationId) {
    const app = await ApplicationRepository.findById(applicationId);
    if (!app) {
      throw ApiError.notFound('Application not found');
    }

    // Find the first subsystem to get the workspace path
    const subSystem = await SubSystemRepository.findOne({ application: applicationId });
    if (!subSystem) {
      throw ApiError.notFound('No subsystems found for this application. Cannot determine workspace path.');
    }
    
    if (subSystem.import_type !== 'GIT') {
      throw ApiError.badRequest('Application is not a Git repository.');
    }

    return subSystem.workspace_path;
  }

  /**
   * Checks the status of a Git repository (clean, behind, ahead).
   * @param {string} applicationId 
   * @returns {Promise<Object>}
   */
  async getApplicationGitStatus(applicationId) {
    let workspace_path;
    try {
      workspace_path = await this.#getAppWorkspace(applicationId);
    } catch (error) {
      // If it's not a Git app, just return non-repo status
      if (error.statusCode === 400 && error.message.includes('not a Git repository')) {
        return { isRepo: false };
      }
      throw error;
    }

    const isRepo = await fse.pathExists(path.join(workspace_path, '.git'));
    if (!isRepo) {
      return { isRepo: false };
    }

    const git = simpleGit(workspace_path);
    
    try {
      await git.fetch();
      const status = await git.status();
      
      return {
        isRepo: true,
        isClean: status.isClean(),
        behind: status.behind,
        ahead: status.ahead,
        current: status.current,
        files: status.files.map(f => f.path),
      };
    } catch (gitError) {
      logger.error(`Git status check failed for ${applicationId} at ${workspace_path}`, { error: gitError.message });
      throw ApiError.internalError(`Git operation failed: ${gitError.message}`);
    }
  }

  /**
   * Pulls changes from the remote and re-scans/merges .env.example variables.
   * @param {string} applicationId 
   * @returns {Promise<Object>}
   */
  async pullApplicationChanges(applicationId) {
    const workspace_path = await this.#getAppWorkspace(applicationId);
    const git = simpleGit(workspace_path);

    const status = await git.status();
    if (!status.isClean()) {
      throw ApiError.conflict(`Local changes detected in ${workspace_path}. Cannot pull.`);
    }

    const pullResult = await git.pull();
    logger.info(`Pull successful for ${applicationId}`, { files: pullResult.files });

    // After pull, re-scan all subsystems for env var changes
    const subsystems = (await SubSystemRepository.findAll({ application: applicationId }, { limit: 9999 })).data;
    const allUpdates = [];

    for (const sub of subsystems) {
      const envParsePath = path.join(sub.workspace_path, sub.repo_path || '.');
      const newEnvVars = await EnvScanService.parseEnvFile(envParsePath);

      if (newEnvVars.length === 0) {
        continue;
      }
      
      const existingVars = await EnvironmentVariableRepository.findBySubSystem(sub._id);
      const existingMap = new Map(existingVars.map(v => [v.key, v.value]));
      const finalVars = [];
      const newKeys = new Set();

      // 1. Process all keys from the .env.example
      for (const newVar of newEnvVars) {
        // If key already exists in DB, keep its *value*.
        // If it's a new key, use the *default value* from .env.example.
        finalVars.push({
          key: newVar.key,
          value: existingMap.has(newVar.key) ? existingMap.get(newVar.key) : newVar.value,
          is_from_example: newVar.is_from_example
        });
        newKeys.add(newVar.key);
      }

      // 2. Add back any existing DB vars that *were not* in the .env.example
      // (These are custom variables added by the user)
      for (const oldVar of existingVars) {
        if (!newKeys.has(oldVar.key)) {
          finalVars.push({
            key: oldVar.key,
            value: oldVar.value,
         
            is_from_example: false // It's not from the example file
          });
        }
      }

      // 3. Bulk update (deletes all old, inserts all final)
      await EnvironmentVariableRepository.bulkUpdate(sub._id, finalVars);
      allUpdates.push({ 
        subSystemName: sub.name, 
        totalVars: finalVars.length, 
        newKeys: newEnvVars.filter(v => !existingMap.has(v.key)).map(v => v.key)
      });
    }

    logger.info(`Env var merge complete for ${applicationId}`, { allUpdates });
    return { pullResult, envUpdates: allUpdates };
  }

  /**
   * Discards all local changes (staged, unstaged, untracked) by resetting to HEAD and cleaning.
   * @param {string} applicationId 
   * @returns {Promise<Object>}
   */
  async stashApplicationChanges(applicationId) {
    const workspace_path = await this.#getAppWorkspace(applicationId);
    const git = simpleGit(workspace_path);

    const status = await git.status();
    if (status.isClean()) {
      return { message: 'Workspace já está limpo. Nenhuma alteração descartada.' };
    }

    try {
      // 1. Reset any staged/unstaged changes
      await git.reset(['--hard', 'HEAD']);
      
      // 2. Remove untracked files (-f) and directories (-d)
      await git.clean('f', ['-d']);
      
      const successMessage = 'Alterações locais (staged, unstaged e untracked) foram descartadas com sucesso.';
      logger.info(`Workspace reset successful for ${applicationId} at ${workspace_path}`);
      return { message: successMessage };
      
    } catch (gitError) {
      logger.error(`Git reset/clean failed for ${applicationId} at ${workspace_path}`, { error: gitError.message });
      throw ApiError.internalError(`Git operation failed: ${gitError.message}`);
    }
  }
}

module.exports = new GitService();