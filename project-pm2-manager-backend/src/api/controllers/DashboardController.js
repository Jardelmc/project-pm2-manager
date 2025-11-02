const asyncHandler = require('../../utils/asyncHandler');
const DashboardService = require('../../core/services/DashboardService');
const os = require('os'); // Import OS
const ApiError = require('../../utils/ApiError'); // Import ApiError

class DashboardController {
  /**
   * Gets a merged list of all SubSystems from the DB and their
   * live status from PM2, plus aggregate stats.
   */
  getStatus = asyncHandler(async (req, res) => {
    const statusData = await DashboardService.getDashboardStatus();
    res.status(200).json({ success: true, data: statusData });
  });

  /**
   * Starts (or restarts) all known subsystems.
   */
  startAll = asyncHandler(async (req, res) => {
    const results = await DashboardService.restartAllSubSystems();
    res.status(200).json({ 
      success: true, 
      message: 'Comando "start all" enviado.',
      data: results 
    });
  });

  /**
   * Stops all known subsystems.
   */
  stopAll = asyncHandler(async (req, res) => {
    const results = await DashboardService.stopAllSubSystems();
    res.status(200).json({ 
      success: true, 
      message: 'Comando "stop all" enviado.',
      data: results 
    });
  });

  /**
   * Restarts all known subsystems.
   */
  restartAll = asyncHandler(async (req, res) => {
    const results = await DashboardService.restartAllSubSystems();
    res.status(200).json({ 
      success: true, 
      message: 'Comando "restart all" enviado.',
      data: results 
    });
  });

  // --- Novas Rotas ---

  /**
   * Gets local network interfaces.
   */
  getNetworkInfo = asyncHandler(async (req, res) => {
    const nets = os.networkInterfaces();
    const results = [];
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
        if ((net.family === 'IPv4' || net.family === 'IPv6') && !net.internal) {
          results.push({
            name: name,
            family: net.family,
            address: net.address,
          });
        }
      }
    }
    res.status(200).json({ success: true, data: results });
  });

  /**
   * Generates a random secret.
   */
  generateSecret = asyncHandler(async (req, res) => {
    const { type = 'hex', length = 32 } = req.body;
    
    try {
      const secret = await DashboardService.generateSecret(type, length);
      res.status(200).json({ success: true, data: { secret } });
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw ApiError.internalError(`Failed to generate secret: ${error.message}`);
    }
  });
}

module.exports = new DashboardController();