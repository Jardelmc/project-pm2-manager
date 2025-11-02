const pm2 = require("pm2");
const logger = require("../../../config/loggerConfig");

const list = () => {
  return new Promise((resolve, reject) => {
    pm2.list((err, processList) => {
      if (err) {
        if (
          err.message &&
          (err.message.includes("Not connected") ||
            err.message.includes("ECONNREFUSED"))
        ) {
          logger.warn("PM2 daemon not running, returning empty list.");
          return resolve([]);
        }
        logger.error("Failed to get PM2 list via API:", {
          message: err.message,
        });
        return reject(err);
      }
      resolve(processList);
    });
  });
};

const getModuleStatus = async (moduleName) => {
  try {
    const processList = await list();
    return processList.find((p) => p.name === moduleName) || null;
  } catch (error) {
    logger.error(`Failed to get status for module ${moduleName}`, {
      error: error.message,
    });
    return null;
  }
};

module.exports = { list, getModuleStatus };