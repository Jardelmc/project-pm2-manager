const { runPm2Command } = require("./pm2Executor");
const logger = require("../../../config/loggerConfig");

const getLogs = async (pm2Name) => {
  const runLogCommand = async (flag) => {
    try {
      const { stdout } = await runPm2Command("pm2", [
        "logs",
        pm2Name,
        "--lines",
        "200",
        "--nostream",
        "--raw",
        flag,
      ]);
      return stdout;
    } catch (error) {
      if (
        error.message.includes("logs are empty") ||
        error.message.includes("No logs")
      ) {
        return flag === "--out"
          ? "No output logs found."
          : "No error logs found.";
      }
      logger.warn(`Failed to get logs for ${pm2Name} (${flag})`, {
        error: error.message,
      });
      return `Error fetching logs: ${error.message}`;
    }
  };

  try {
    const [stdout, stderr] = await Promise.all([
      runLogCommand("--out"),
      runLogCommand("--err"),
    ]);
    return { stdout, stderr };
  } catch (parallelError) {
    logger.error(`Failed to run log commands in parallel for ${pm2Name}`, {
      error: parallelError.message,
    });
    return {
      stdout: `Fatal error fetching logs: ${parallelError.message}`,
      stderr: `Fatal error fetching logs: ${parallelError.message}`,
    };
  }
};

module.exports = { getLogs };