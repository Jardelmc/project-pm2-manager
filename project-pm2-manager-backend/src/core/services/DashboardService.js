const ApplicationRepository = require('../repositories/ApplicationRepository');
const SubSystemRepository = require('../repositories/SubSystemRepository');
const PM2Service = require('./PM2Service');
const logger = require('../../config/loggerConfig');
const BulkControlService = require('./BulkControlService');
const crypto = require('crypto'); // Import Crypto
const ApiError = require('../../utils/ApiError'); // Import ApiError

class DashboardService {
  /**
   * Fetches all subsystems from the database, merges their live
   * status from PM2.list(), and calculates aggregate statistics.
   * @returns {Promise<Object>} Object containing { systems: Array, stats: Object }
   */
  async getDashboardStatus() {
    try {
      // Run DB queries and PM2 list in parallel
      const [pm2List, subSystemsResult, applicationsResult] = await Promise.all([
        PM2Service.list(),
        SubSystemRepository.findAll({}, { limit: 9999, sort: { name: 1 } }),
        ApplicationRepository.findAll({}, { limit: 9999 })
      ]);

      const pm2Map = new Map(pm2List.map(p => [p.name, p]));
      const appMap = new Map(applicationsResult.data.map(a => [a._id.toString(), a]));

      // Stats counters
      let totalRunning = 0;
      let totalStopped = 0;
      let totalErrored = 0;
      let totalCpu = 0;
      let totalMemory = 0;

      const mergedData = subSystemsResult.data.map(sub => {
        const app = appMap.get(sub.application.toString());
        const pm2 = pm2Map.get(sub.pm2_name);

        // FIX: Calculate uptime duration
        let calculatedUptime = 0;
        if (pm2 && pm2.pm2_env && pm2.pm2_env.pm_uptime && (pm2.pm2_env.status === 'online' || pm2.pm2_env.status === 'RUNNING')) {
            // pm_uptime is the timestamp when the process 
 
            // started
        
            calculatedUptime = Date.now() - pm2.pm2_env.pm_uptime;
        }

        // Extract AXM metrics (if they exist)
        const axm_monitor = pm2?.pm2_env?.axm_monitor || {};
        const http_metric = axm_monitor['HTTP'] || {};
        const active_req_metric = axm_monitor['Active requests'] || {};

 
         const pm2_data = pm2 ? {
 
           status: pm2.pm2_env.status,
      
          monit: pm2.monit,
          restart_time: pm2.pm2_env.restart_time || 0,
          uptime: calculatedUptime, // Use calculated duration
          // Add new metrics
          active_requests: active_req_metric.value ||
 0,
          req_per_min: http_metric.value ||
 '0 req/min'
        } : {
          status: 'STOPPED',
          monit: { cpu: 0, memory: 0 },
          restart_time: 0, // This might be inaccurate if stopped, but PM2 doesn't persist it.
 uptime: 0,
          // Add new metrics with defaults
          active_requests: 0,
          req_per_min: '0 req/min'
        };

        // --- Calculate Stats ---
        const currentStatus = (pm2_data.status || 'UNKNOWN').toUpperCase();
        if (currentStatus === 'RUNNING' || currentStatus === 'ONLINE') {
          totalRunning++;
        } else if (currentStatus === 'ERRORED' || currentStatus === 'FAILED') {
          totalErrored++;
        } else {
          totalStopped++;
 // Covers STOPPED, UNKNOWN, etc.
        }

        totalCpu += pm2_data.monit.cpu ||
 0;
        totalMemory += pm2_data.monit.memory || 0;
        // --- End Stats ---

        return {
          ...sub.toObject(),
          applicationName: app ?
 app.name : 'N/A',
          pm2: pm2_data
        };
      });

      return {
        systems: mergedData,
        stats: {
          total: mergedData.length,
          running: totalRunning,
          stopped: totalStopped,
          errored: totalErrored,
          totalCpu: totalCpu,
          totalMemory: totalMemory
        }
      
 
      };

    } catch (error) {
      logger.error('Failed to get dashboard status', { error: error.message, stack: error.stack });
      throw new Error(`Failed to retrieve dashboard status: ${error.message}`);
    }
  }

  /**
   * Stops all subsystems known to the database *that have been deployed*.
   */
  async stopAllSubSystems() {
    // REATORADO: Delegar para o BulkControlService com filtro vazio (global)
    return BulkControlService.stopAll({});
  }

  /**
   * Restarts all subsystems known to the database *that have been deployed*.
   * (This will also start stopped processes).
   */
  async restartAllSubSystems() {
    // REATORADO: Delegar para o BulkControlService com filtro vazio (global)
    return BulkControlService.restartAll({});
  }

  /**
   * Generates a random secret string.
   * @param {string} type - The format ('hex' or 'base64').
   * @param {number} length - The number of *bytes* to generate.
   * @returns {Promise<string>}
   */
  async generateSecret(type, length) {
    if (type !== 'hex' && type !== 'base64') {
      throw ApiError.badRequest("Invalid secret type. Must be 'hex' or 'base64'.");
    }

    const byteLength = parseInt(length, 10);
    if (isNaN(byteLength) || byteLength < 16 || byteLength > 128) {
      throw ApiError.badRequest('Byte length must be a number between 16 and 128.');
    }

    return new Promise((resolve, reject) => {
      crypto.randomBytes(byteLength, (err, buffer) => {
        if (err) {
          return reject(ApiError.internalError(`Crypto error: ${err.message}`));
        }
        resolve(buffer.toString(type));
      });
    });
  }
}

module.exports = new DashboardService();