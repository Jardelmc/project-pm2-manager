const asyncHandler = require('../../utils/asyncHandler');
const PM2Service = require('../../core/services/PM2Service');
const ApiError = require('../../utils/ApiError');
const logger = require('../../config/loggerConfig');

const MODULE_NAME = 'pm2-logrotate';

class LogRotateController {
  
  /**
   * Fetches the current status and configuration of pm2-logrotate.
   */
  getStatus = asyncHandler(async (req, res) => {
    const process = await PM2Service.getModuleStatus(MODULE_NAME);

    if (!process) {
      return res.status(200).json({ 
        success: true, 
        data: { 
          installed: false, 
          config: null 
        } 
      });
    }

    // The config is stored in the 'env' object of the module process
    const envConfig = process.pm2_env.env || {};
    
    // Extract and format the configuration
    const config = {
      rotate_interval: envConfig.rotate_interval || '0 0 * * *',
      max_size: envConfig.max_size || '10M',
      retain: envConfig.retain || '30',
      compress: envConfig.compress || false,
      date_format: envConfig.date_format || 'YYYY-MM-DD_HH-mm-ss',
    };

    res.status(200).json({ 
      success: true, 
      data: { 
        installed: true, 
        config: config 
      } 
    });
  });

  /**
   * Installs the pm2-logrotate module.
   */
  install = asyncHandler(async (req, res) => {
    try {
      const result = await PM2Service.installModule(MODULE_NAME);
      res.status(201).json({ 
        success: true, 
        message: 'pm2-logrotate installation successful.',
        data: result 
      });
    } catch (error) {
      logger.error('Failed to install pm2-logrotate', { error: error.message });
      throw ApiError.internalError(`Failed to install pm2-logrotate: ${error.message}`);
    }
  });

  /**
   * Updates the configuration for pm2-logrotate.
   */
  updateConfig = asyncHandler(async (req, res) => {
    const { 
      rotate_interval, 
      max_size, 
      retain, 
      compress,
      date_format
    } = req.body;

    // Validate if the module is installed first
    const process = await PM2Service.getModuleStatus(MODULE_NAME);
    if (!process) {
      throw ApiError.notFound('pm2-logrotate is not installed. Cannot set config.');
    }

    try {
      const promises = [];
      
      if (rotate_interval !== undefined) {
        promises.push(PM2Service.setModuleConfig(MODULE_NAME, 'rotate_interval', rotate_interval));
      }
      if (max_size !== undefined) {
        promises.push(PM2Service.setModuleConfig(MODULE_NAME, 'max_size', max_size));
      }
      if (retain !== undefined) {
        promises.push(PM2Service.setModuleConfig(MODULE_NAME, 'retain', String(retain)));
      }
      if (compress !== undefined) {
        promises.push(PM2Service.setModuleConfig(MODULE_NAME, 'compress', String(compress)));
      }
      if (date_format !== undefined) {
        promises.push(PM2Service.setModuleConfig(MODULE_NAME, 'date_format', date_format));
      }

      await Promise.all(promises);

      // Restart the module to apply changes
      await PM2Service.restart(MODULE_NAME);

      // Send back the new status
      await this.getStatus(req, res);

    } catch (error) {
      logger.error('Failed to update pm2-logrotate config', { error: error.message });
      throw ApiError.internalError(`Failed to update config: ${error.message}`);
    }
  });
}

module.exports = new LogRotateController();