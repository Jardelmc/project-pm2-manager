const spawn = require('cross-spawn');
const logger = require('../config/loggerConfig');

/**
 * Spawns a child process and returns its output as a string.
 * @param {string} command - The command to run.
 * @param {string[]} args - The command arguments.
 * @param {string} cwd - The working directory.
 * @returns {Promise<string>} - The combined stdout and stderr.
 */
const spawnProcess = (command, args, cwd) => {
  return new Promise((resolve, reject) => {
    const process = spawn(command, args, { cwd });
    let output = '';

    process.stdout.on('data', (data) => {
      output += data.toString();
    });

    process.stderr.on('data', (data) => {
      output += data.toString();
    });

    process.on('close', (code) => {
      if (code !== 0) {
        logger.error(`Process ${command} failed in ${cwd}`, { code, output });
        return reject(new Error(`Command failed: ${command} ${args.join(' ')}\nOutput:\n${output}`));
      }
      resolve(output);
    });

    process.on('error', (err) => {
      logger.error(`Failed to start process ${command} in ${cwd}`, { error: err.message });
      reject(err);
    });
  });
};

module.exports = { spawnProcess };