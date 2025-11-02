const pm2 = require('pm2');
const logger = require('../../../config/loggerConfig');

class PM2BusConnector {
  constructor(clientManager) {
    this.clientManager = clientManager;
    if (!this.clientManager) {
      throw new Error('PM2BusConnector requires a ClientManager instance.');
    }
    logger.info('PM2BusConnector initialized.');
  }

  connect() {
    pm2.connect(true, (err) => {
      if (err) {
        logger.error('Failed to connect to PM2 daemon:', err);
        // Don't exit process, allow retries or API-only mode
        return;
      }
      logger.info('Connected to PM2 daemon.');

      pm2.launchBus((err, bus) => {
        if (err) {
          logger.error('Failed to launch PM2 Event Bus:', err);
          return;
        }
        logger.info('Connected to PM2 Event Bus.');

        // bus.on('log:out', (log) => { // Removed
        //   this.handleLog(log, 'log:out'); // Removed
        // }); // Removed

        // bus.on('log:err', (log) => { // Removed
        //   this.handleLog(log, 'log:err'); // Removed
        // }); // Removed

        // Listen for process events for dashboard
        bus.on('process:event', (packet) => {
          if (packet && packet.process && packet.event) {
            this.clientManager.broadcastToDashboard(JSON.stringify({
              type: 'process:event',
              data: {
                event: packet.event,
                name: packet.process.name,
                pm_id: packet.process.pm_id,
              }
            }));
          }
        });
        
      });
    });
  }

  // handleLog(log, type) { // Removed
  // } // Removed
}

module.exports = PM2BusConnector;