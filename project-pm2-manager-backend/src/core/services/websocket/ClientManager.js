const logger = require('../../../config/loggerConfig');

class ClientManager {
  constructor() {
    // this.clients = new Map(); // Removed: Will be handled by StreamingLogManager
    this.dashboardClients = new Set(); // value: Set<WebSocket>
    logger.info('WebSocket ClientManager initialized.');
  }

  /**
   * Subscribes a client to a specific PM2 log stream.
   * @param {WebSocket} ws 
   * @param {string} pm2Name 
   */
  // subscribe(ws, pm2Name) { // Removed
  // }

  /**
   * Subscribes a client to the global dashboard stream.
   * @param {WebSocket} ws 
   */
  subscribeToDashboard(ws) {
    this.unsubscribe(ws); // Unsubscribe from any old room first
    ws.pm2_name = null;
    ws.isDashboardClient = true;
    this.dashboardClients.add(ws);
    logger.info(`WebSocket client subscribed to [DASHBOARD]`);
  }

  /**
   * Unsubscribes a client from all streams (logs and dashboard).
   * @param {WebSocket} ws 
   */
  unsubscribe(ws) {
    // Unsubscribe from log room
    // const pm2Name = ws.pm2_name; // Removed
    // if (pm2Name && this.clients.has(pm2Name)) { // Removed
    // } // Removed

    // Unsubscribe from dashboard
    if (ws.isDashboardClient) {
      this.dashboardClients.delete(ws);
      ws.isDashboardClient = false;
      logger.info(`WebSocket client unsubscribed from [DASHBOARD]`);
    }
  }

  /**
   * Broadcasts a log payload to a specific room.
   * @param {string} pm2Name 
   * @param {string} payload 
   */
  // broadcast(pm2Name, payload) { // Removed
  // }

  /**
   * Broadcasts a dashboard payload to all dashboard clients.
   * @param {string} payload 
   */
  broadcastToDashboard(payload) {
    if (this.dashboardClients.size > 0) {
      for (const ws of this.dashboardClients) {
        if (ws.readyState === ws.OPEN) {
          ws.send(payload, (err) => {
            if (err) {
              logger.warn(`Failed to send dashboard data to client`, { error: err.message });
            }
          });
        }
      }
    }
  }
}

module.exports = ClientManager;