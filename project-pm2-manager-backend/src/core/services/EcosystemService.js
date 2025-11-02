const fs = require('fs').promises;
const path = require('path');
const logger = require('../../config/loggerConfig');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const EnvironmentVariableRepository = require('../repositories/EnvironmentVariableRepository');

class EcosystemService {
  /**
   * Generates and saves an ecosystem.config.js file for a Node.js SubSystem.
   * @param {string} subSystemId - The ID of the SubSystem.
   * @returns {Promise<string | null>} - The content of the generated ecosystem file, or null if it's not a Node.js app (e.g., FRONTEND).
   */
  async generateEcosystemFile(subSystemId) {
    const subSystem = await SubSystemRepository.findById(subSystemId);
    if (!subSystem) {
      throw new Error('SubSystem not found for ecosystem generation.');
    }

    // If it's a frontend, no ecosystem file is needed;
    // PM2 will use 'serve'
    if (subSystem.sub_system_type === 'FRONTEND') {
      logger.info(`SubSystem ${subSystem.name} is FRONTEND. Skipping ecosystem file generation.`);
      await SubSystemRepository.updateById(subSystemId, { ecosystem_config: null });
      return null;
    }

    const envVars = await EnvironmentVariableRepository.findBySubSystem(subSystemId);
    const envObject = envVars.reduce((acc, v) => {
      acc[v.key] = v.value;
      return acc;
    }, {});
    // Ensure the assigned_port is set as the PORT environment variable
    envObject['PORT'] = subSystem.assigned_port;
    
    const cwd = path.join(subSystem.workspace_path, subSystem.repo_path || '.');
    let script;
    let args;
    let interpreter;

    try {
      const pkgPath = path.join(cwd, 'package.json');
      const pkgContent = await fs.readFile(pkgPath, 'utf8');
      const pkgJson = JSON.parse(pkgContent);

      if (pkgJson.scripts && pkgJson.scripts.start) {
        const parts = pkgJson.scripts.start.split(' ');
        const command = parts[0];
        const commandArgs = parts.slice(1);

        if (command === 'node') {
          script = commandArgs[0]; // e.g., src/server.js
          args = commandArgs.slice(1).join(' '); // any remaining args
          interpreter = undefined; // Let PM2 default to node
          logger.info(`Parsed 'node' script: script=${script}, args=${args}, interpreter=default`);
        } else {
          // Handle other executables like 'next', 'ts-node', etc.
          script = process.platform === 'win32' ? `${command}.cmd` : command;
          args = commandArgs.join(' ');
          interpreter = 'none';
          logger.info(`Parsed 'other' script: script=${script}, args=${args}, interpreter=none`);
        }
      } else if (pkgJson.main) {
        script = pkgJson.main;
        args = undefined;
        interpreter = undefined; // Let PM2 default to node
        logger.info(`Using 'main' field: script=${script}, interpreter=default`);
      } else {
        // Fallback if neither exists
        logger.warn(`No 'start' script or 'main' field found for ${subSystem.name}. Defaulting to 'index.js'.`);
        script = 'index.js';
        args = undefined;
        interpreter = undefined;
      }
    } catch (error) {
      logger.warn(`Could not read package.json for ${subSystem.name}. Defaulting to 'index.js'.`, { error: error.message });
      script = 'index.js';
      args = undefined;
      interpreter = undefined;
    }

    const ecosystemConfig = {
      apps: [
        {
          name: subSystem.pm2_name,
          script: script,
          ...(args && { args: args }),
          ...(interpreter && { interpreter: interpreter }),
          cwd: cwd,
          env: envObject,
        },
      ],
    };

    const ecosystemFileContent = `module.exports = ${JSON.stringify(ecosystemConfig, null, 2)};`;
    
    // Save the config content to the database
    await SubSystemRepository.updateById(subSystemId, { ecosystem_config: ecosystemFileContent });

    return ecosystemFileContent;
  }

  /**
   * Generates and saves a .env file based on the SubSystem's variables.
   * @param {string} subSystemId - The ID of the SubSystem.
   * @returns {Promise<string>} - The path to the generated file.
   */
  async generateEnvFile(subSystemId) {
    const subSystem = await SubSystemRepository.findById(subSystemId);
    if (!subSystem) {
      throw new Error('SubSystem not found for .env generation.');
    }

    const envVars = await EnvironmentVariableRepository.findBySubSystem(subSystemId);
    
    // Format: KEY=VALUE
    const fileContent = envVars
      .map(v => `${v.key}=${v.value}`) // Simple formatting
      .join('\n');

    const cwd = path.join(subSystem.workspace_path, subSystem.repo_path || '.');
    const targetPath = path.join(cwd, '.env');

    try {
      await fs.writeFile(targetPath, fileContent, 'utf8');
      logger.info(`Successfully generated .env file at ${targetPath} for SubSystem ${subSystem.name}`);
      return targetPath;
    } catch (error) {
      logger.error(`Failed to write .env file at ${targetPath}`, { error: error.message });
      throw new Error(`Failed to write .env file: ${error.message}`);
    }
  }
}

module.exports = new EcosystemService();