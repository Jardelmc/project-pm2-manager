const coreController = require('./subsystem/core.controller');
const deployController = require('./subsystem/deploy.controller');
const pm2Controller = require('./subsystem/pm2.controller');
const envController = require('./subsystem/env.controller');
const logController = require('./subsystem/log.controller');
const scriptController = require('./subsystem/script.controller'); // Add this

class SubSystemController {
  constructor() {
    this.bulkCreate = coreController.bulkCreate;
    this.getById = coreController.getById;
    
    this.startDeploy = deployController.startDeploy;

    this.getPM2Status = pm2Controller.getPM2Status;
    this.controlPM2 = pm2Controller.controlPM2;
    
    this.getEnvVars = envController.getEnvVars;
    this.updateEnvVars = envController.updateEnvVars;
    this.generateEnvFile = envController.generateEnvFile;
    
    this.getLogs = logController.getLogs;
    this.downloadLogs = logController.downloadLogs;
    this.clearCurrentLogFile = logController.clearCurrentLogFile;
    this.clearRotatedLogs = logController.clearRotatedLogs;
    
    // Add this
    this.getAvailableScripts = scriptController.getAvailableScripts;
    // this.executeScript = scriptController.executeScript; // Removed
  }
}

module.exports = new SubSystemController();