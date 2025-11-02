const asyncHandler = require('../../../utils/asyncHandler');
const SubSystemRepository = require('../../../core/repositories/SubSystemRepository');
const PM2Service = require('../../../core/services/PM2Service');
const ApiError = require('../../../utils/ApiError');
const os = require('os');
const path = require('path');
const archiver = require('archiver');
const fs = require('fs').promises;
const { glob } = require('glob');
const logger = require('../../../config/loggerConfig');

class SubSysLogController {

  /**
   * Private helper to get the PM2 process description.
   * This is the source of truth for log paths.
   */
  #getProcessDescription = async (subSystemId) => {
    const subSystem = await SubSystemRepository.findById(subSystemId);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found');
    }

    const pm2List = await PM2Service.list();
    const process = pm2List.find(p => p.name === subSystem.pm2_name);

    if (!process) {
      throw ApiError.notFound('Process not found in PM2 list. It may be stopped or deleted.');
    }
    
    if (!process.pm2_env) {
       throw ApiError.internalError('PM2 process description is missing environment data.');
    }
    
    return { 
      pm2_env: process.pm2_env, 
      pm2Name: subSystem.pm2_name 
    };
  }

  getLogs = asyncHandler(async (req, res) => {
    const subSystem = await SubSystemRepository.findById(req.params.id);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found');
    }
    
    // This command reads from the PM2 daemon/buffer, which is correct.
    const { stdout, stderr } = await PM2Service.getLogs(subSystem.pm2_name);
    
    res.status(200).json({ success: true, data: { out_log: stdout, err_log: stderr } });
  });

  downloadLogs = asyncHandler(async (req, res) => {
    // FIX: Get paths from PM2, don't guess.
    const { pm2_env, pm2Name } = await this.#getProcessDescription(req.params.id);
    
    const outLogPath = pm2_env.pm_out_log_path;
    const errLogPath = pm2_env.pm_err_log_path;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${pm2Name}-logs.zip"`);

    const archive = archiver('zip', {
      zlib: { level: 9 }
    });

    archive.on('warning', (err) => {
      if (err.code === 'ENOENT') {
      } else {
        throw err;
      }
    });

    archive.on('error', (err) => {
      throw err;
    });

    archive.pipe(res);

    if (outLogPath) {
      try {
          await fs.access(outLogPath);
          archive.file(outLogPath, { name: `${pm2Name}-out.log` });
      } catch (error) {
          archive.append(`--- ${pm2Name}-out.log not found at ${outLogPath} ---`, { name: `${pm2Name}-out.log` });
      }
    } else {
      archive.append(`--- ${pm2Name}-out.log path not defined by PM2 ---`, { name: `${pm2Name}-out.log` });
    }
    
    if (errLogPath) {
      try {
          await fs.access(errLogPath);
          archive.file(errLogPath, { name: `${pm2Name}-error.log` });
      } catch (error) {
          archive.append(`--- ${pm2Name}-error.log not found at ${errLogPath} ---`, { name: `${pm2Name}-error.log` });
      }
    } else {
      archive.append(`--- ${pm2Name}-error.log path not defined by PM2 ---`, { name: `${pm2Name}-error.log` });
    }

    await archive.finalize();
  });

  clearCurrentLogFile = asyncHandler(async (req, res) => {
    const { type } = req.body;
    if (!type || !['out', 'err'].includes(type)) {
      throw ApiError.badRequest("Invalid log type. Must be 'out' or 'err'.");
    }
    
    // FIX: Get paths from PM2, don't guess.
    const { pm2_env } = await this.#getProcessDescription(req.params.id);

    const logPath = type === 'out' 
      ? pm2_env.pm_out_log_path
      : pm2_env.pm_err_log_path;

    if (!logPath) {
      throw ApiError.notFound(`Log path for type '${type}' not defined by PM2.`);
    }

    try {
      await fs.truncate(logPath, 0);
      res.status(200).json({ success: true, message: `Log file ${path.basename(logPath)} cleared.` });
    } catch (error) {
      if (error.code === 'ENOENT') {
        // This means PM2 has a path registered that no longer exists.
        logger.warn(`Log file not found at path specified by PM2: ${logPath}`, { error: error.message });
        throw ApiError.notFound(`Log file not found at path: ${logPath}.`);
      } else {
        logger.error(`Failed to truncate log file: ${logPath}`, { error: error.message });
        throw ApiError.internalError(`Failed to clear log file: ${error.message}`);
      }
    }
  });

  clearRotatedLogs = asyncHandler(async (req, res) => {
    // FIX: Get paths from PM2 to determine the correct directory.
    const { pm2_env, pm2Name } = await this.#getProcessDescription(req.params.id);
    
    // Use the directory from a known log file.
    const outLogPath = pm2_env.pm_out_log_path;
    if (!outLogPath) {
      throw ApiError.notFound('Cannot determine log directory as pm_out_log_path is not set.');
    }

    const pm2LogDir = path.dirname(outLogPath);

    // Patterns for rotated logs (e.g., -out.log.1.gz) in the correct directory
    const outPattern = path.join(pm2LogDir, `${pm2Name}-out.log.*.gz`).replace(/\\/g, '/');
    const errPattern = path.join(pm2LogDir, `${pm2Name}-error.log.*.gz`).replace(/\\/g, '/');

    try {
      const outFiles = await glob(outPattern);
      const errFiles = await glob(errPattern);
      const allFiles = [...outFiles, ...errFiles];

      if (allFiles.length === 0) {
        return res.status(200).json({ success: true, message: 'No rotated logs found to delete.' });
      }

      await Promise.all(allFiles.map(f => fs.unlink(f)));
      
      res.status(200).json({ success: true, message: `Successfully deleted ${allFiles.length} rotated log files.` });
    } catch (error) {
      logger.error(`Failed to delete rotated logs for ${pm2Name}`, { error: error.message });
      throw ApiError.internalError(`Failed to delete rotated logs: ${error.message}`);
    }
  });
}

module.exports = new SubSysLogController();