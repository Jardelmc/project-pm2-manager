const os = require("os");
const { runPm2Command } = require("./pm2Executor");
const { list } = require("./pm2Api");
const logger = require("../../../config/loggerConfig");

const getStartupCommand = () => {
  if (os.platform() === "win32") {
    throw new Error("PM2_WINDOWS_UNSUPPORTED");
  }
  return runPm2Command("pm2", ["startup"]);
};

const unstartup = () => {
  if (os.platform() === "win32") {
    throw new Error("PM2_WINDOWS_UNSUPPORTED");
  }
  return runPm2Command("pm2", ["unstartup"]);
};

const save = () => {
  return runPm2Command("pm2", ["save"]);
};

const resurrect = () => {
  logger.info('Running "pm2 resurrect"...');
  return runPm2Command("pm2", ["resurrect"]);
};

const restoreSavedProcessesOnWindows = async () => {
  if (os.platform() !== "win32") {
    return;
  }

  let processList;
  try {
    processList = await list();
  } catch (error) {
    logger.error("Failed to get PM2 list during restore check.", {
      error: error.message,
    });
    processList = [];
  }

  if (processList.length > 0) {
    logger.info("PM2 processes are already running. Skipping restore.");
    return;
  }

  logger.warn(
    "No PM2 processes found running on Windows. Attempting to restore from save file (pm2 resurrect)..."
  );
  try {
    const { stderr } = await resurrect();
    if (stderr && !stderr.includes("successfully resurrected")) {
      logger.warn("PM2 resurrect finished with stderr:", { stderr });
    } else {
      logger.info("PM2 resurrect command successful.");
    }
  } catch (error) {
    if (error.message.includes("No processes saved")) {
      logger.info("No PM2 save file found to resurrect.");
    } else {
      logger.error('Failed to run "pm2 resurrect".', {
        error: error.message,
      });
    }
  }
};

module.exports = {
  getStartupCommand,
  unstartup,
  save,
  resurrect,
  restoreSavedProcessesOnWindows,
};