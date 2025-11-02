const simpleGit = require('simple-git');
const fs = require('fs');
const fse = require('fs-extra');
const path = require('path');
const os = require('os');
const { globSync } = require('glob');
const AdmZip = require('adm-zip');
const logger = require('../../config/loggerConfig');
const ApiError = require('../../utils/ApiError');
const EnvScanService = require('./EnvScanService'); // Import new service

class ImportService {

  /**
   * Scans a directory for package.json files and .env ports.
   * @param {string} basePath - The absolute path to scan.
   * @returns {Promise<Array<Object>>}
   */
  async scanDirectory(basePath) {
    try {
      const packageJsonPaths = globSync('**/package.json', {
        cwd: basePath,
        ignore: '**/node_modules/**',
        absolute: true,
      });

      const results = [];

      for (const pkgPath of packageJsonPaths) {
        try {
          const fileContent = await fs.promises.readFile(pkgPath, 'utf8');
          const packageJsonContent = JSON.parse(fileContent);
          
          const repoPath = path.dirname(path.relative(basePath, pkgPath));
          const dirName = path.basename(repoPath);

          let systemName;
          if (repoPath === '.') {
            // If it's the root, use the package.json name or 'root'
            systemName = packageJsonContent.name || 'root';
          } else {
            // For sub-directories, prefer the directory name
            systemName = dirName !== '.' ? dirName : packageJsonContent.name;
          }
          
          // Try to find a port
          const directoryPath = path.dirname(pkgPath);
          // Use the centralized EnvScanService
          const envVars = await EnvScanService.parseEnvFile(directoryPath);
          const portVar = envVars.find(v => v.key === 'PORT');
          const detected_port = (portVar && !isNaN(portVar.value)) ? parseInt(portVar.value, 10) : null;

          results.push({
            name: systemName,
            path: repoPath === '.' ? '.' : repoPath.replace(/\\/g, '/'), // Normalize path separators
            packageJsonContent,
            detected_port: detected_port
          });
        } catch (readError) {
          logger.warn(`Failed to read or parse package.json at ${pkgPath}`, { error: readError.message });
        }
      }
      
      // If multiple projects are found (e.g., a monorepo) and one is the root ('.'),
      // return only the non-root projects.
      if (results.length > 1 && results.some(r => r.path === '.')) {
        const filteredResults = results.filter(r => r.path !== '.');
        if (filteredResults.length > 0) {
            return filteredResults;
        }
      }

      return results;
    } catch (error) {
      logger.error('Failed during directory scan', { error: error.message });
      throw ApiError.internalError('Failed to scan directory.');
    }
  }

  /**
   * Analyzes a Git repository by cloning it and scanning for package.json files.
   * @param {string} gitUrl - The URL of the Git repository.
   * @returns {Promise<{results: Array<Object>, tempPath: string}>}
   */
  async analyzeGitRepo(gitUrl) {
    const tempDir = path.join(os.tmpdir(), `pm2-manager-git-${Date.now()}`);
    logger.info(`Cloning ${gitUrl} into ${tempDir}`);

    try {
      await fse.ensureDir(tempDir);
      const git = simpleGit();
      await git.clone(gitUrl, tempDir, { '--depth': 1 });

      logger.info(`Clone successful. Scanning directory: ${tempDir}`);
      const analysisResults = await this.scanDirectory(tempDir);
      return { results: analysisResults, tempPath: tempDir };
    } catch (error) {
      logger.error(`Failed to analyze Git repo ${gitUrl}`, { error: error.message, stack: error.stack });
      // We still need to clean up even if clone/scan fails
      try {
        await fse.remove(tempDir);
        logger.info(`Cleaned up failed git import directory: ${tempDir}`);
      } catch (cleanError) {
        logger.error(`Failed to clean up temp directory: ${tempDir}`, { error: cleanError.message });
      }
      throw ApiError.badRequest(`Failed to clone or analyze repository: ${error.message}`);
    }
    // Note: We don't clean up tempDir on success here,
    // because it will be needed by SubSystemSercice.createSubSystems.
    // `bulk-create` *must* be responsible for cleaning the `tempPath`.
  }

  /**
   * Analyzes a ZIP file buffer by extracting it and scanning for package.json files.
   * @param {Buffer} fileBuffer - The buffer of the ZIP file.
   * @returns {Promise<{results: Array<Object>, tempPath: string}>}
   */
  async analyzeZip(fileBuffer) {
    const tempDir = path.join(os.tmpdir(), `pm2-manager-zip-${Date.now()}`);
    logger.info(`Extracting ZIP file into ${tempDir}`);

    try {
      await fse.ensureDir(tempDir);

      const zip = new AdmZip(fileBuffer);
      zip.extractAllTo(tempDir, /*overwrite*/ true);

      logger.info(`ZIP extraction successful. Scanning directory: ${tempDir}`);
      const analysisResults = await this.scanDirectory(tempDir);
      return { results: analysisResults, tempPath: tempDir };
    } catch (error) {
      logger.error(`Failed to analyze ZIP file`, { error: error.message, stack: error.stack });
      // Clean up on failure
      try {
        await fse.remove(tempDir);
        logger.info(`Cleaned up failed zip import directory: ${tempDir}`);
      } catch (cleanError) {
        logger.error(`Failed to clean up temp directory: ${tempDir}`, { error: cleanError.message });
      }
      throw ApiError.internalError(`Failed to extract or analyze ZIP file: ${error.message}`);
    }
  }
}

module.exports = new ImportService();