const logger = require('../../config/loggerConfig');
const DeployRepository = require('../repositories/DeployRepository');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const ApiError = require('../../utils/ApiError');
const DeployRunner = require('./DeployRunner');

class DeployService {
  /**
   * Creates a new deploy record and starts the deploy process.
   * @param {string} subSystemId - The ID of the SubSystem.
   * @param {string} userId - The ID of the user triggering the deploy.
   * @param {boolean} pullChanges - Flag from the controller.
   * @returns {Promise<Object>} - The newly created Deploy document.
   */
  async createNewDeploy(subSystemId, userId, pullChanges = true) {
    const subSystem = await SubSystemRepository.findById(subSystemId);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found.');
    }

    const deployData = {
      subsystem: subSystemId,
      triggered_by: userId,
      status: 'PENDING',
      pull_changes: pullChanges,
    };
    const newDeploy = await DeployRepository.create(deployData);

    // Start the deploy process asynchronously
    DeployRunner.runDeploy(newDeploy._id).catch(err => {
      // This catch is for uncaught errors inside runDeploy's initial setup
      logger.error(`Fatal error starting runDeploy for ${newDeploy._id}`, { error: err.message });
      DeployRepository.updateById(newDeploy._id, { status: 'FAILED', logs: `Fatal error: ${err.message}` });
    });

    return newDeploy;
  }
}

module.exports = new DeployService();