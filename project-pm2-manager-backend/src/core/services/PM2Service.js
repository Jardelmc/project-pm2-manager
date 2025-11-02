const pm2Api = require("./pm2/pm2Api");
const pm2Core = require("./pm2/pm2Core");
const pm2Log = require("./pm2/pm2Log");
const pm2Module = require("./pm2/pm2Module");
const pm2Startup = require("./pm2/pm2Startup");

class PM2Service {
  
  getStartupCommand() {
    return pm2Startup.getStartupCommand();
  }

  unstartup() {
    return pm2Startup.unstartup();
  }

  list() {
    return pm2Api.list();
  }

  start(ecosystemPath) {
    return pm2Core.start(ecosystemPath);
  }

  serve(name, staticPath, port) {
    return pm2Core.serve(name, staticPath, port);
  }

  stop(pm2Name) {
    return pm2Core.stop(pm2Name);
  }

  restart(pm2Name) {
    return pm2Core.restart(pm2Name);
  }

  delete(pm2Name) {
    return pm2Core.delete(pm2Name);
  }

  save() {
    return pm2Startup.save();
  }

  resurrect() {
    return pm2Startup.resurrect();
  }

  getLogs(pm2Name) {
    return pm2Log.getLogs(pm2Name);
  }

  getModuleStatus(moduleName) {
    return pm2Api.getModuleStatus(moduleName);
  }

  installModule(moduleName) {
    return pm2Module.installModule(moduleName);
  }

  setModuleConfig(moduleName, key, value) {
    return pm2Module.setModuleConfig(moduleName, key, value);
  }

  restoreSavedProcessesOnWindows() {
    return pm2Startup.restoreSavedProcessesOnWindows();
  }
}

module.exports = new PM2Service();