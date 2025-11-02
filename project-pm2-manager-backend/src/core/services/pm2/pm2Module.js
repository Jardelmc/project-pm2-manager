const { runPm2Command } = require("./pm2Executor");

const installModule = (moduleName) => {
  return runPm2Command("pm2", ["install", moduleName, "--no-color"]);
};

const setModuleConfig = (moduleName, key, value) => {
  return runPm2Command("pm2", ["set", `${moduleName}:${key}`, value]);
};

module.exports = { installModule, setModuleConfig };