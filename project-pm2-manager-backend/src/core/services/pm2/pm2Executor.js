const spawn = require("cross-spawn");
const logger = require("../../../config/loggerConfig");

const runPm2Command = (command, args = []) => {
  return new Promise((resolve, reject) => {
    const process = spawn(command, args);

    let stdout = "";
    let stderr = "";

    process.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    process.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    process.on("close", (code) => {
      if (code !== 0) {
        const errorMessage =
          stderr || stdout || `PM2 command failed with code ${code}`;
        logger.error(`PM2 command failed: ${command} ${args.join(" ")}`, {
          code,
          errorMessage,
        });
        return reject(new Error(errorMessage));
      }

      logger.info(`PM2 command success: ${command} ${args.join(" ")}`);
      resolve({ stdout, stderr });
    });

    process.on("error", (err) => {
      logger.error(`Failed to start PM2 process: ${command}`, {
        error: err.message,
      });
      reject(err);
    });
  });
};

module.exports = { runPm2Command };