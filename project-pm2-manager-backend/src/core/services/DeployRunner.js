const fs = require('fs').promises;
const fse = require('fs-extra');
const path = require('path');
const simpleGit = require('simple-git');
const logger = require('../../config/loggerConfig');
const DeployRepository = require('../repositories/DeployRepository');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const PM2Service = require('./PM2Service');
const ApiError = require('../../utils/ApiError');
const { spawnProcess } = require('../../utils/processUtil');
const EcosystemService = require('./EcosystemService');

class DeployRunner {
  /**
   * The main asynchronous deploy process.
   * @param {string} deployId - The ID of the Deploy record.
   */
  async runDeploy(deployId) {
    let deployRecord = await DeployRepository.findById(deployId);
    if (!deployRecord) {
      logger.error(`Deploy ${deployId} not found. Aborting runDeploy.`);
      return;
    }

    let subSystem = await SubSystemRepository.findById(deployRecord.subsystem);
    if (!subSystem) {
      await DeployRepository.updateById(deployId, { status: 'FAILED', logs: 'Associated SubSystem not found.' });
      return;
    }

    let fullLog = `Deploy initiated for ${subSystem.name} (Type: ${subSystem.sub_system_type})...\n`;
    try {
      // 1. CLONING / SOURCE PREPARATION
      await DeployRepository.updateById(deployId, { status: 'CLONING', logs: fullLog });
      const pullChanges = deployRecord.pull_changes;

      if (subSystem.import_type === 'GIT') {
        fullLog += `Checking workspace: ${subSystem.workspace_path}\n`;
        const isRepo = await fse.pathExists(path.join(subSystem.workspace_path, '.git'));
        
        if (!isRepo) {
          fullLog += `No repository found. Cloning from: ${subSystem.source_url}\n`;
          await fse.emptyDir(subSystem.workspace_path);
          const git = simpleGit();
          await git.clone(subSystem.source_url, subSystem.workspace_path, { '--depth': 1 });
        } else {
          // It is a repo, check if we should pull
          if (pullChanges) {
            fullLog += 'Pull changes option is enabled. Checking for local changes...\n';
            const git = simpleGit(subSystem.workspace_path);
            
            try {
              const status = await git.status();
              if (!status.isClean()) {
                const dirtyFiles = status.files.map(f => `${f.path} (${f.working_dir})`).join(', ');
                fullLog += `ERROR: Local changes detected in the workspace. Cannot pull.\nFiles: ${dirtyFiles}\n`;
                throw new Error(`Local changes detected in the workspace. Please commit or stash changes before deploying: ${dirtyFiles}`);
              }

              fullLog += 'Workspace is clean. Pulling from origin...\n';
              await git.pull();

            } catch (gitError) {
              fullLog += `Git operation failed: ${gitError.message}.\n`;
              throw gitError;
            }
          } else {
            fullLog += 'Pull changes option is disabled. Using existing files.\n';
          }
        }
      } else if (subSystem.import_type === 'ZIP') {
        fullLog += `Using existing ZIP-based workspace: ${subSystem.workspace_path}\n`;
        // For ZIP imports, files are copied by SubSystemSercice during 'bulk-create'.
        // We just proceed to install/build.
      } else {
        throw new Error(`Deploy for import_type '${subSystem.import_type}' not yet implemented.`);
      }
      
      const cwd = path.join(subSystem.workspace_path, subSystem.repo_path || '.');
      fullLog += `Workspace prepared at: ${cwd}\n`;
      
      // 2. INSTALLING
      await DeployRepository.updateById(deployId, { status: 'INSTALLING', logs: fullLog });
      fullLog += 'Running npm install...\n';
      const installOutput = await spawnProcess('npm', ['install'], cwd);
      fullLog += `NPM Install Output:\n${installOutput}\n`;
      
      // 3. BUILDING (Only for FRONTEND)
      if (subSystem.sub_system_type === 'FRONTEND') {
        try {
          const pkgPath = path.join(cwd, 'package.json');
          const pkgContent = await fs.readFile(pkgPath, 'utf8');
          const pkgJson = JSON.parse(pkgContent);
          
          if (pkgJson.scripts && pkgJson.scripts.build) {
            await DeployRepository.updateById(deployId, { status: 'BUILDING', logs: fullLog });

            // --- START MODIFICATION ---
            // Generate .env file *before* building
            fullLog += 'Generating .env file before build...\n';
            try {
              const envFilePath = await EcosystemService.generateEnvFile(subSystem._id);
              fullLog += `.env file generated at: ${envFilePath}\n`;
            } catch (envError) {
              fullLog += `Warning: Failed to generate .env file. Build will proceed without it. Error: ${envError.message}\n`;
              logger.warn(`Failed to generate .env for ${subSystem.name} during build`, { error: envError.message });
            }
            // --- END MODIFICATION ---

            fullLog += 'Running npm run build...\n';
            const buildOutput = await spawnProcess('npm', ['run', 'build'], cwd);
            fullLog += `NPM Build Output:\n${buildOutput}\n`;
          } else {
             fullLog += `Skipping build step (no 'build' script found in package.json).\n`;
          }
        } catch (error) {
          fullLog += `Skipping build step (package.json not found).\n`;
        }
      }
      
      // 4. STARTING
      await DeployRepository.updateById(deployId, { status: 'STARTING', logs: fullLog });
      fullLog += 'Stopping existing process (if any)...\n';
      
      try {
        // Stop and delete to ensure a clean start
        await PM2Service.stop(subSystem.pm2_name);
        await PM2Service.delete(subSystem.pm2_name);
        fullLog += `Process ${subSystem.pm2_name} stopped and deleted.\n`;
      } catch (error) {
        fullLog += `Process ${subSystem.pm2_name} not found or already stopped. Continuing...\n`;
      }

      // Branching logic for starting
      if (subSystem.sub_system_type === 'BACKEND') {
        fullLog += 'Generating and saving ecosystem file for BACKEND...\n';
        const ecosystemFileContent = await EcosystemService.generateEcosystemFile(subSystem._id);
        
        if (!ecosystemFileContent) {
           throw new Error('Failed to generate ecosystem file for BACKEND process.');
        }

        // Update subsystem variable with the new config
        subSystem.ecosystem_config = ecosystemFileContent;
        
        const ecosystemFilePath = path.join(subSystem.workspace_path, 'ecosystem.temp.config.js');
        let startOutput;
        try {
          await fs.writeFile(ecosystemFilePath, ecosystemFileContent);
          fullLog += `Starting Node.js process with PM2: ecosystem.temp.config.js\n`;
          startOutput = await PM2Service.start(ecosystemFilePath);
        } finally {
          // Always attempt to remove the temporary file
          try {
            await fs.unlink(ecosystemFilePath);
            fullLog += 'Temporary ecosystem file removed.\n';
          } catch (unlinkError) {
            logger.warn(`Failed to remove temporary ecosystem file: ${ecosystemFilePath}`, unlinkError);
          }
        }
        
        // FIX: Check stderr from PM2 for errors, as 'start' can succeed even if launch fails
        if (startOutput.stderr && (startOutput.stderr.includes('[PM2][ERROR]') || startOutput.stderr.includes('spawn EINVAL'))) {
            fullLog += `PM2 Start Output:\n${startOutput.stdout}\n${startOutput.stderr}\n`;
            throw new Error(`PM2 failed to start the process:\n${startOutput.stderr}`);
        }
        
        fullLog += `PM2 Start Output:\n${startOutput.stdout}\n${startOutput.stderr}\n`;
      } else if (subSystem.sub_system_type === 'FRONTEND') {
        fullLog += 'Starting FRONTEND static server...\n';
        const port = subSystem.assigned_port;
        
        // Find the build output directory
        let staticPath = path.join(cwd, 'dist'); // Default
        try {
          await fs.access(staticPath);
          fullLog += `Found build output at: ${staticPath}\n`;
        } catch (e) {
          fullLog += `Build output folder 'dist' not found. Trying 'build'...\n`;
          const buildPath = path.join(cwd, 'build');
          try {
            await fs.access(buildPath);
            staticPath = buildPath;
            fullLog += `Found build output at: ${staticPath}\n`;
          } catch (e2) {
             throw new Error(`Build output folder not found. Looked for 'dist' and 'build' in ${cwd}.`);
          }
        }

        fullLog += `Starting static server for ${staticPath} on port ${port}...\n`;
        const startOutput = await PM2Service.serve(subSystem.pm2_name, staticPath, port);
        
        // FIX: Check stderr from PM2 for errors
        if (startOutput.stderr && startOutput.stderr.includes('[PM2][ERROR]')) {
            fullLog += `PM2 Serve Output:\n${startOutput.stdout}\n${startOutput.stderr}\n`;
            throw new Error(`PM2 failed to start the static server:\n${startOutput.stderr}`);
        }
        
        fullLog += `PM2 Serve Output:\n${startOutput.stdout}\n${startOutput.stderr}\n`;
      } else {
         throw new Error(`Unknown sub_system_type: '${subSystem.sub_system_type}'`);
      }

      fullLog += 'Saving PM2 process list...\n';
      await PM2Service.save();
      
      // 5. SUCCESS
      fullLog += 'Deploy successful!\n';
      await DeployRepository.updateById(deployId, { status: 'SUCCESS', logs: fullLog });
      await SubSystemRepository.updateById(subSystem._id, { 
        last_deploy: deployId, 
        status: 'RUNNING',
        ecosystem_config: subSystem.ecosystem_config // Ensure the new config is saved
      });
    } catch (error) {
      logger.error(`Deploy ${deployId} failed for SubSystem ${subSystem.name}`, { error: error.message, stack: error.stack });
      fullLog += `\n--- DEPLOY FAILED ---\n${error.message}\n${error.stack || ''}\n`;
      await DeployRepository.updateById(deployId, { status: 'FAILED', logs: fullLog });
      await SubSystemRepository.updateById(subSystem._id, { status: 'ERRORED' });
    }
  }
}

module.exports = new DeployRunner();