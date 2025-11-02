const fs = require('fs').promises;
const fse = require('fs-extra');
const path = require('path');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const ApplicationRepository = require('../repositories/ApplicationRepository');
const EnvironmentVariableRepository = require('../repositories/EnvironmentVariableRepository');
const SettingService = require('./SettingService');
const logger = require('../../config/loggerConfig');
const ApiError = require('../../utils/ApiError');
const EnvScanService = require('./EnvScanService'); // Import new service

class SubSystemSercice {

  /**
   * Creates one or more SubSystems for an Application.
   * @param {string} applicationId - The ID of the parent Application.
   * @param {Array<Object>} systems - Array of system definitions from analysis (must include type and port).
   * @param {string} tempPath - The temporary path where the repo was cloned/extracted.
   * @returns {Promise<Array<Object>>} - An array of the newly created SubSystem documents.
   */
  async createSubSystems(applicationId, systems, tempPath) {
    if (!applicationId || !Array.isArray(systems) || systems.length === 0 || !tempPath) {
      throw ApiError.badRequest('Missing required fields: applicationId, systems array, or tempPath.');
    }

    // Validate incoming systems data
    for (const system of systems) {
      if (!system.sub_system_type || !['BACKEND', 'FRONTEND'].includes(system.sub_system_type)) {
        throw ApiError.badRequest(`System '${system.name}' is missing or has an invalid 'sub_system_type'.`);
      }
      if (!system.assigned_port || isNaN(parseInt(system.assigned_port, 10))) {
        throw ApiError.badRequest(`System '${system.name}' is missing or has an invalid 'assigned_port'.`);
      }
    }

    const application = await ApplicationRepository.findById(applicationId);
    if (!application) {
      throw ApiError.notFound('Application not found.');
    }

    const workspacePath = await SettingService.getWorkspacePath(); // Throws if not set
    let createdSubSystems = [];

    // All systems share the same source and temp path
    const referenceSystem = systems[0];
    let projectName;

    // Determine the project name from the source_url
    if (referenceSystem.import_type === 'GIT') {
      projectName = path.basename(referenceSystem.source_url, '.git');
    } else { // ZIP
      projectName = path.basename(referenceSystem.source_url, '.zip');
    }
    
    // Sanitize project name (e.g., ai-dev-suite)
    projectName = projectName.replace(/[^a-z0-9-_.]/gi, '_');

    // Create one single workspace for the entire project
    const projectWorkspacePath = path.join(workspacePath, application.name, projectName);

    try {
      // Copy the entire temp repo to the permanent project workspace *once*
      await fse.ensureDir(projectWorkspacePath);
      await fse.copy(tempPath, projectWorkspacePath);
      logger.info(`Copied all files from ${tempPath} to ${projectWorkspacePath}`);

      createdSubSystems = await Promise.all(systems.map(async (system) => {
        
        // Generate a sanitized pm2_name (e.g., "my-app_api-service")
        const appNameSafe = application.name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
        const systemNameSafe = system.name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
        const pm2Name = `${appNameSafe}_${systemNameSafe}`;

        const subSystemData = {
          name: system.name,
          application: applicationId,
    
          import_type: system.import_type, 
          source_url: system.source_url,
          repo_path: system.repo_path || '.',
          pm2_name: pm2Name,
          workspace_path: projectWorkspacePath, // All subsystems share this root path
          status: 'STOPPED', // Default status on creation
          sub_system_type: system.sub_system_type, // From payload
     
          assigned_port: parseInt(system.assigned_port, 10), // From payload
        };

        // Parse env files from the *correct* sub-project directory
        const envParsePath = path.join(projectWorkspacePath, system.repo_path || '.');
        logger.info(`Parsing env file for ${system.name} at: ${envParsePath}`);
        
        // Use the centralized EnvScanService
        const envVars = await EnvScanService.parseEnvFile(envParsePath);

        // Create the SubSystem in the database
        const newSubSystem = await SubSystemRepository.create(subSystemData);

        // If env vars were found, save them
        if (envVars.length > 0) {
          logger.info(`[Service] Saving ${envVars.length} env vars for subsystem ${newSubSystem._id}.`);
          // bulkUpdate handles deleting old and inserting new
          await EnvironmentVariableRepository.bulkUpdate(newSubSystem._id, envVars);
          logger.info(`[Service] Successfully saved env vars for ${newSubSystem._id}.`);
        }

        return newSubSystem;
      }));
    } catch (error) {
      logger.error('Error during subsystem creation', { error: error.message, stack: error.stack });
      // Attempt to clean up the created project folder on error
      try {
        await fse.remove(projectWorkspacePath);
        logger.warn(`Cleaned up failed project workspace: ${projectWorkspacePath}`);
      } catch (cleanError) {
         logger.error(`Failed to clean up project workspace after error: ${projectWorkspacePath}`, { error: cleanError.message });
      }
      throw ApiError.internalError(`Failed to create subsystems: ${error.message}`);
    } finally {
      // Always clean up the temporary directory
      try {
        await fse.remove(tempPath);
        logger.info(`Cleaned up temporary import directory: ${tempPath}`);
      } catch (cleanError) {
        logger.error(`Failed to clean up temp directory: ${tempPath}`, { error: cleanError.message });
      }
    }

    return createdSubSystems;
  }
}

module.exports = new SubSystemSercice();