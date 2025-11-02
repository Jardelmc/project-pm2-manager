const ApplicationRepository = require('../repositories/ApplicationRepository');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const EnvironmentVariableRepository = require('../repositories/EnvironmentVariableRepository'); // Import
const ApiError = require('../../utils/ApiError');
const PM2Service = require('./PM2Service');
const logger = require('../../config/loggerConfig'); // Import

class ApplicationService {
  async create(applicationData) {
    return ApplicationRepository.create(applicationData);
  }

  async getAll(options = {}) {
    // Run DB queries and PM2 list in parallel
    const [appResult, pm2List] = await Promise.all([
      ApplicationRepository.findAll({}, options),
      PM2Service.list()
    ]);

    if (appResult.data.length === 0) {
      return appResult;
    }

    const pm2Map = new Map(pm2List.map(p => [p.name, p]));

    // Get all app IDs from the current page
    const appIds = appResult.data.map(app => app._id);

    // Fetch all subsystems for these applications
    const subSystemsResult = await SubSystemRepository.findAll(
      { application: { $in: appIds } },
      { limit: 9999, sort: { name: 1 } } // High limit to get all subsystems
    );

    // Group subsystems by application ID for efficient mapping
    const subSystemsByAppId = subSystemsResult.data.reduce((acc, sub) => {
      const appId = sub.application.toString();
      if (!acc[appId]) {
        acc[appId] = [];
      }
      
      // Merge PM2 data
      const pm2 = pm2Map.get(sub.pm2_name);

      let calculatedUptime = 0;
      if (pm2 && pm2.pm2_env && pm2.pm2_env.pm_uptime && (pm2.pm2_env.status === 'online' 
 || pm2.pm2_env.status === 'RUNNING')) {
          calculatedUptime = Date.now() - pm2.pm2_env.pm_uptime;
      }

      const axm_monitor = pm2?.pm2_env?.axm_monitor || {};
      const http_metric = axm_monitor['HTTP'] || {};
      const active_req_metric = axm_monitor['Active requests'] || {};

      const pm2_data = pm2 ? {
        status: pm2.pm2_env.status,
        monit: pm2.monit,
        restart_time: pm2.pm2_env.restart_time || 0,
  
        uptime: calculatedUptime,
        active_requests: active_req_metric.value || 0,
        req_per_min: http_metric.value ||
 '0 req/min'
      } : {
        status: 'STOPPED',
        monit: { cpu: 0, memory: 0 },
        restart_time: sub.pm2?.restart_time ||
 0,
        uptime: 0,
        active_requests: 0,
        req_per_min: '0 req/min'
      };

      const populatedSub = {
        ...sub.toObject(),
        pm2: pm2_data
      };

      acc[appId].push(populatedSub);
      return acc;
    }, {});

    // Map subsystems to their respective applications
    const populatedApps = appResult.data.map(app => ({
      ...app.toObject(),
      subsystems: subSystemsByAppId[app._id.toString()] || []
    }));

    return { ...appResult, data: populatedApps };
  }

  async getById(id) {
    // Run DB queries and PM2 list in parallel
    const [application, pm2List] = await Promise.all([
      ApplicationRepository.findById(id),
      PM2Service.list()
    ]);

    if (!application) {
      throw ApiError.notFound('Application not found');
    }

    const pm2Map = new Map(pm2List.map(p => [p.name, p]));

    // Find all subsystems for this specific application
    const subSystemsResult = await SubSystemRepository.findAll(
      { application: id },
      { limit: 9999, sort: { name: 1 } } // High limit to get all
    );

    // Merge PM2 data into subsystems
    const populatedSubsystems = subSystemsResult.data.map(sub => {
      const pm2 = pm2Map.get(sub.pm2_name);

      let calculatedUptime = 0;
      if (pm2 && pm2.pm2_env && pm2.pm2_env.pm_uptime && (pm2.pm2_env.status === 'online' || pm2.pm2_env.status === 'RUNNING')) {
          calculatedUptime = Date.now() - pm2.pm2_env.pm_uptime;
      }

      const axm_monitor = pm2?.pm2_env?.axm_monitor || {};
      const http_metric = axm_monitor['HTTP'] || {};
      
 const active_req_metric = axm_monitor['Active requests'] || {};

      const pm2_data = pm2 ? {
        status: pm2.pm2_env.status,
        monit: pm2.monit,
        restart_time: pm2.pm2_env.restart_time || 0,
        uptime: calculatedUptime,
        active_requests: active_req_metric.value || 0,
        req_per_min: http_metric.value || '0 req/min'
      } : {
        status: 'STOPPED',
     
       monit: { cpu: 0, memory: 0 },
        restart_time: sub.pm2?.restart_time || 0, // Keep old restart count
        uptime: 0,
        active_requests: 0,
        req_per_min: '0 req/min'
      };

      return {
        ...sub.toObject(),
        pm2: pm2_data // Add the live pm2 data
      };
    });

    // Return the application object populated with its subsystems
    return { ...application.toObject(), subsystems: populatedSubsystems };
  }

  async update(id, updateData) {
    const application = await ApplicationRepository.updateById(id, updateData);
    if (!application) {
      throw ApiError.notFound('Application not found');
    }
    return application;
  }

  async delete(id) {
    // Note: This does not yet delete associated subsystems.
    // A more robust implementation would cascade the delete or prevent it.
    const application = await ApplicationRepository.deleteById(id);
    if (!application) {
      throw ApiError.notFound('Application not found');
    }
    return application;
  }

  // --- Novos Métodos de Env ---

  /**
   * Fetches all subsystems for an application and their associated environment variables.
   * @param {string} applicationId - The ID of the Application.
   * @returns {Promise<Array<Object>>} - [{ _id, name, assigned_port, envVars: [...] }]
   */
  async getAllEnvVarsByApp(applicationId) {
    const subSystemsResult = await SubSystemRepository.findAll(
      { application: applicationId },
      { limit: 9999, sort: { name: 1 } }
    );

    if (!subSystemsResult.data || subSystemsResult.data.length === 0) {
      return [];
    }

    const populatedSubSystems = await Promise.all(
      subSystemsResult.data.map(async (sub) => {
        const envVars = await EnvironmentVariableRepository.findBySubSystem(sub._id);
        return {
          _id: sub._id,
          name: sub.name,
          assigned_port: sub.assigned_port,
          envVars: envVars
        };
      })
    );

    return populatedSubSystems;
  }

  /**
   * Updates environment variables for multiple subsystems in parallel.
   * @param {string} applicationId - The ID of the Application (for re-fetching).
   * @param {Array<Object>} payload - [{ subSystemId, envVars: [...] }]
   * @returns {Promise<Array<Object>>} - The updated data structure.
   */
  async updateAllEnvVarsByApp(applicationId, payload) {
    logger.info(`Bulk updating env vars for application ${applicationId}`);

    try {
      await Promise.all(
        payload.map(item => {
          if (!item.subSystemId || !Array.isArray(item.envVars)) {
            throw new Error('Invalid payload item: missing subSystemId or envVars array.');
          }
          // Use the existing bulkUpdate repository method
          return EnvironmentVariableRepository.bulkUpdate(item.subSystemId, item.envVars);
        })
      );

      logger.info(`Bulk update successful for application ${applicationId}. Re-fetching data...`);
      
      // Return the fresh data
      return this.getAllEnvVarsByApp(applicationId);

    } catch (error) {
      logger.error(`Bulk update failed for application ${applicationId}`, { error: error.message });
      throw ApiError.internalError(`Failed to update environment variables: ${error.message}`);
    }
  }
}

module.exports = new ApplicationService();