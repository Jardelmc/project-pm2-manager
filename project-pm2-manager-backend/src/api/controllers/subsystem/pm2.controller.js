const asyncHandler = require('../../../utils/asyncHandler');
const PM2Service = require('../../../core/services/PM2Service');
const SubSystemRepository = require('../../../core/repositories/SubSystemRepository');
const ApiError = require('../../../utils/ApiError');
const os = require('os');
const path = require('path');
const fs = require('fs').promises;
const logger = require('../../../config/loggerConfig');

class SubSysPM2Controller {
  getPM2Status = asyncHandler(async (req, res) => {
    const subSystem = await SubSystemRepository.findById(req.params.id);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found');
    }

    try {
      const pm2List = await PM2Service.list();
      const process = pm2List.find(p => p.name === subSystem.pm2_name);

      if (!process) {
        return res.status(200).json({ success: true, data: { status: 'STOPPED', cpu: 0, memory: 0 } });
      }

    
      const status = {
        status: process.pm2_env.status,
        cpu: process.monit.cpu,
        memory: process.monit.memory,
      };
      res.status(200).json({ success: true, data: status });
    } catch (error) {
      res.status(200).json({ success: true, data: { status: 'UNKNOWN', cpu: 0, memory: 0 } });
    }
  });

  controlPM2 = asyncHandler(async (req, res) => {
    const { action } = req.body;
    if (!action || !['start', 'stop', 'restart', 'delete'].includes(action)) {
      throw ApiError.badRequest("Invalid action. Must be 'start', 'stop', 'restart', or 'delete'.");
    }

    const subSystem = await SubSystemRepository.findById(req.params.id);
    if (!subSystem) {
      throw ApiError.notFound('SubSystem not found');
    }

    let result;
    switch (action) {
      case 'start':
        if (subSystem.sub_system_type === 'FRONTEND') {
          result = await PM2Service.restart(subSystem.pm2_name);
        } else {
          logger.info(`Regenerating ecosystem config for 'start' action: ${subSystem.name}`);
          
          if (!subSystem.ecosystem_config) {
            throw ApiError.badRequest('SubSystem has no deploy configuration. Please deploy it first.');
          }

          const ecosystemFilePath = path.join(subSystem.workspace_path, 'ecosystem.temp.config.js');
          try {
            await fs.writeFile(ecosystemFilePath, subSystem.ecosystem_config);
            result = await PM2Service.start(ecosystemFilePath);
          } finally {
            try {
              await fs.unlink(ecosystemFilePath);
            } catch (unlinkError) {
              logger.warn(`Failed to remove temporary ecosystem file: ${ecosystemFilePath}`, unlinkError);
            }
          }
        }
        await SubSystemRepository.updateById(subSystem._id, { status: 'RUNNING' });
        break;
      case 'restart':
        result = await PM2Service.restart(subSystem.pm2_name);
        await SubSystemRepository.updateById(subSystem._id, { status: 'RUNNING' });
        break;
      case 'stop':
        result = await PM2Service.stop(subSystem.pm2_name);
        await SubSystemRepository.updateById(subSystem._id, { status: 'STOPPED' });
        break;
      case 'delete':
        result = await PM2Service.delete(subSystem.pm2_name);
        await SubSystemRepository.updateById(subSystem._id, { status: 'STOPPED' });
        break;
      default:
        throw ApiError.badRequest('Invalid action.');
    }
    
    res.status(200).json({ success: true, data: result });
  });
}

module.exports = new SubSysPM2Controller();