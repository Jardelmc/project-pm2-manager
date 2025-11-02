const logger = require("../../config/loggerConfig");
const SettingService = require("./SettingService");
const { spawnProcess } = require("../../utils/processUtil");
const ApiError = require("../../utils/ApiError");
const https = require("https");
const fs = require("fs");
const fse = require("fs-extra");
const path = require("path");
const AdmZip = require("adm-zip");

const INSTALLER_URL =
  "https://github.com/jessety/pm2-installer/archive/refs/heads/main.zip";

class InstallerService {
  async #downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(dest);
      https
        .get(url, (response) => {
          // Handle redirects
          if (response.statusCode === 302 || response.statusCode === 301) {
            logger.info(`Redirecting download to ${response.headers.location}`);
            this.#downloadFile(response.headers.location, dest)
              .then(resolve)
              .catch(reject);
            return;
          }
          if (response.statusCode !== 200) {
            reject(
              new Error(
                `Download failed with status code: ${response.statusCode}`
              )
            );
            return;
          }
          response.pipe(file);
          file.on("finish", () => {
            file.close(resolve);
          });
        })
        .on("error", (err) => {
          fs.unlink(dest, () => reject(err));
        });
    });
  }

  async #extractZip(zipPath, targetDir) {
    try {
      const zip = new AdmZip(zipPath);
      const entries = zip.getEntries();
      const rootDir = entries[0].entryName.split("/")[0]; // e.g., "pm2-installer-main"

      zip.extractAllTo(targetDir, /*overwrite*/ true);

      const extractedRoot = path.join(targetDir, rootDir);

      // Move contents from 'pm2-installer-main' up to the targetDir
      await fse.copy(extractedRoot, targetDir, { overwrite: true });

      // Clean up the now-empty rootDir and the zip
      await fse.remove(extractedRoot);
      await fse.remove(zipPath);

      logger.info(`Extracted zip and moved contents to ${targetDir}`);
    } catch (error) {
      logger.error(`Failed to extract zip ${zipPath}`, {
        error: error.message,
      });
      throw new Error(`Failed to extract zip: ${error.message}`);
    }
  }

  async downloadAndExtract() {
    let installerPath;
    try {
      installerPath = await SettingService.getToolsPath("pm2-installer");
    } catch (error) {
      throw ApiError.badRequest(
        `Workspace path is not set. Please configure it first. ${error.message}`
      );
    }

    const tempZipPath = path.join(installerPath, "pm2-installer-main.zip");

    try {
      logger.info(`Ensuring directory: ${installerPath}`);
      await fse.ensureDir(installerPath);

      logger.info(`Downloading pm2-installer from ${INSTALLER_URL}...`);
      await this.#downloadFile(INSTALLER_URL, tempZipPath);

      logger.info(`Download complete. Extracting ${tempZipPath}...`);
      await this.#extractZip(tempZipPath, installerPath);

      logger.info(`Running 'npm install' in ${installerPath}...`);
      const installOutput = await spawnProcess(
        "npm",
        ["install"],
        installerPath
      );

      return {
        message: "pm2-installer baixado, extraído e instalado com sucesso.",
        output: installOutput,
      };
    } catch (error) {
      logger.error("Failed to download and extract pm2-installer", {
        error: error.message,
        stack: error.stack,
      });
      // Clean up failed install
      try {
        await fse.remove(installerPath);
      } catch (cleanError) {
        logger.warn(`Failed to cleanup installer directory: ${installerPath}`, {
          error: cleanError.message,
        });
      }
      throw ApiError.internalError(
        `Falha na instalação do pm2-installer: ${error.message}`
      );
    }
  }

  async runAction(action) {
    if (
      !action ||
      !["setup", "remove", "configure", "deconfigure", "bundle"].includes(
        action
      )
    ) {
      throw ApiError.badRequest(
        "Ação inválida. Ações permitidas: setup, remove, configure, deconfigure, bundle."
      );
    }

    let installerPath;
    try {
      installerPath = await SettingService.getToolsPath("pm2-installer");
    } catch (error) {
      throw ApiError.badRequest(
        `Workspace path is not set. Please configure it first. ${error.message}`
      );
    }

    try {
      logger.info(`Running 'npm run ${action}' in ${installerPath}...`);
      const output = await spawnProcess("npm", ["run", action], installerPath);

      return {
        message: `Ação '${action}' executada com sucesso.`,
        output: output,
      };
    } catch (error) {
      logger.error(`Failed to run pm2-installer action '${action}'`, {
        error: error.message,
        stack: error.stack,
      });
      throw ApiError.internalError(
        `Falha ao executar '${action}': ${error.message}`
      );
    }
  }
}

module.exports = InstallerService;
