const fs = require('fs').promises;
const path = require('path');
const dotenv = require('dotenv');
const dotenvParseVariables = require('dotenv-parse-variables');
const logger = require('../../config/loggerConfig');

class EnvScanService {
  /**
   * Parses an .env.example or .env file from a directory.
   * @param {string} directoryPath - The absolute path to the directory containing the env file.
   * @returns {Promise<Array<Object>>} - An array of { key, value, is_from_example }
   */
  async parseEnvFile(directoryPath) {
    const envExamplePath = path.join(directoryPath, '.env.example');
    const envPath = path.join(directoryPath, '.env');
    let filePathToParse = null;
    let isFromExample = false;

    try {
      await fs.access(envExamplePath);
      filePathToParse = envExamplePath;
      isFromExample = true;
    } catch (error) {
      // If .env.example doesn't exist, try .env
      try {
        await fs.access(envPath);
        filePathToParse = envPath;
        isFromExample = false;
      } catch (error2) {
        logger.info(`No .env or .env.example found in ${directoryPath}`);
        return [];
      }
    }

    try {
      const fileContent = await fs.readFile(filePathToParse, 'utf8');
      // Pre-process content to add '=' to key-only lines
      const lines = fileContent.split('\n');
      const processedContent = lines.map(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine || trimmedLine.startsWith('#') || trimmedLine.includes('=')) {
          return line;
        }
        // This is a key-only line, add an equals to it
        return `${trimmedLine}=`;
      }).join('\n');

      // 1. Parse the *processed* string content into a basic object
      const basicParsed = dotenv.parse(processedContent);
      // 2. Resolve any variables that reference other variables (e.g., DB_URL=${HOST})
      // This also converts "null" to null, "undefined" to undefined
      const parsedEnv = dotenvParseVariables(basicParsed);
      logger.info(`[EnvScanService.parseEnvFile] Parsed env for ${path.basename(directoryPath)}:`, parsedEnv);

      // 3. Map to final array, ensuring 'value' is *always* a string
      const finalVars = Object.entries(parsedEnv).map(([key, value]) => ({
        key,
        value: value == null ? '' : String(value), // FIX: Convert null/undefined to empty string
        is_from_example: isFromExample
      }));
      
      logger.info(`[EnvScanService.parseEnvFile] Final vars for ${path.basename(directoryPath)} (keys with empty string):`, finalVars.filter(v => v.value === '').map(v => v.key));
      return finalVars;
      
    } catch (parseError) {
      logger.error(`Failed to parse env file: ${filePathToParse}`, { error: parseError.message });
      return [];
    }
  }
}

module.exports = new EnvScanService();