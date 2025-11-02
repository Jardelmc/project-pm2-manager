const { WebSocketServer } = require('ws');
const logger = require('../../config/loggerConfig');
const ClientManager = require('./websocket/ClientManager');
const PM2BusConnector = require('./websocket/PM2BusConnector');
const PM2Service = require('./PM2Service'); // Import PM2Service for polling
const InteractiveScriptRunner = require('./websocket/InteractiveScriptRunner');
const StreamingLogManager = require('./websocket/StreamingLogManager'); // Import new manager

class WebSocketService {
  constructor() {
    this.clientManager = new ClientManager();
    this.pm2BusConnector = new PM2BusConnector(this.clientManager);
    this.streamingLogManager = new StreamingLogManager(); // Instantiate new manager
    this.interactiveScriptRunner = new InteractiveScriptRunner(); // Instantiate runner
    this.scriptClients = new Map(); // key: subSystemId, value: WebSocket
    this.wss = null;
    this.dashboardPoller = null;
  }

  /**
   * Initializes the WebSocket server and attaches it to the HTTP server.
   * @param {http.Server} httpServer - The HTTP server instance from Node.
   */
  init(httpServer) {
    this.wss = new WebSocketServer({
      server: httpServer,
      path: '/api/logs-stream'
    });

    this.pm2BusConnector.connect();

    this.wss.on('connection', (ws) => {
      this.handleConnection(ws);
    });
    logger.info('WebSocketService initialized and attached to HTTP server.');
  }

  /**
   * Starts the dashboard poller if not already running.
   */
  startDashboardPolling() {
    if (this.dashboardPoller) {
      return; // Poller already running
    }
    logger.info('Starting dashboard poller...');
    this.dashboardPoller = setInterval(async () => {
      if (this.clientManager.dashboardClients.size === 0) {
        this.stopDashboardPolling();
        return;
      }
      try {
        const list = await PM2Service.list();
        this.clientManager.broadcastToDashboard(JSON.stringify({
          type: 'process:list',
          data: list
        }));
      
      } catch (error) {
        // Don't log ECONNREFUSED (pm2 daemon down) every 2.5s
        if (!error.message.includes('ECONNREFUSED')) {
           logger.error('Failed to poll PM2 list for dashboard', { error: error.message });
        }
      }
    }, 2500); // Poll every 2.5 seconds
  }

  /**
   * Stops the dashboard poller.
   */
  stopDashboardPolling() {
    if (this.dashboardPoller) {
      logger.info('Stopping dashboard poller (no clients).');
      clearInterval(this.dashboardPoller);
      this.dashboardPoller = null;
    }
  }

  /**
   * Handles a new WebSocket connection.
   * @param {WebSocket} ws - The WebSocket client instance.
   */
  handleConnection(ws) {
    ws.pm2_name = null; // For log streaming
    ws.isDashboardClient = false; // Track dashboard subscription
    ws.subSystemId = null; // Track script subscription
    logger.info('WebSocket client connected.');

    ws.on('message', (message) => {
      this.handleMessage(ws, message);
    });

    ws.on('close', () => {
      this.clientManager.unsubscribe(ws); // Handles dashboard
      this.streamingLogManager.unsubscribe(ws); // Handles log streaming
      
      // If client was running a script, kill it
      if (ws.subSystemId) {
        logger.warn(`Client disconnected, killing script for ${ws.subSystemId}`);
        this.interactiveScriptRunner.kill(ws.subSystemId);
        this.scriptClients.delete(ws.subSystemId);
      }
      
      logger.info('WebSocket client disconnected.');
    });

    ws.on('error', (error) => {
      logger.warn('WebSocket client error:', { error: error.message });
      this.clientManager.unsubscribe(ws); // Handles dashboard
      this.streamingLogManager.unsubscribe(ws); // Handles log streaming
      
      // If client errors, kill script
      if (ws.subSystemId) {
        this.interactiveScriptRunner.kill(ws.subSystemId);
        this.scriptClients.delete(ws.subSystemId);
      }
    });
  }

  /**
   * Handles an incoming message from a WebSocket client.
   * @param {WebSocket} ws - The WebSocket client instance.
   * @param {Buffer} message - The raw message data.
   */
  handleMessage(ws, message) {
    try {
      const msg = JSON.parse(message.toString());

      // Log streaming
      if (msg.action === 'subscribe' && msg.pm2_name) {
        this.streamingLogManager.subscribe(ws, msg.pm2_name);
      
      // Dashboard streaming
      } else if (msg.action === 'subscribe_dashboard') {
        this.clientManager.subscribeToDashboard(ws);
        this.startDashboardPolling(); // Start poller if this is the first client
      
      // --- Interactive Script Actions ---
      } else if (msg.action === 'script:start' && msg.subSystemId && msg.scriptName) {
        logger.info(`WebSocket request to start script: ${msg.scriptName} for ${msg.subSystemId}`);
        
        // Unsubscribe from any other script
        if (ws.subSystemId) {
          this.interactiveScriptRunner.kill(ws.subSystemId);
          this.scriptClients.delete(ws.subSystemId);
        }

        // Check if another client is already running a script for this subsystem
        if (this.interactiveScriptRunner.isRunning(msg.subSystemId)) {
          ws.send(JSON.stringify({ type: 'script:error', error: 'Um script já está em execução para este sub-sistema por outro cliente.' }));
          return;
        }

        this.scriptClients.set(msg.subSystemId, ws);
        ws.subSystemId = msg.subSystemId;
        
        this.interactiveScriptRunner.start(
          msg.subSystemId,
          msg.scriptName,
          // onStdout
          (data) => {
            if (ws.readyState === ws.OPEN) {
              ws.send(JSON.stringify({ type: 'script:stdout', data: data.toString() }));
            }
          },
          // onStderr
          (data) => {
             if (ws.readyState === ws.OPEN) {
              ws.send(JSON.stringify({ type: 'script:stderr', data: data.toString() }));
            }
          },
          // onError
          (err) => {
            if (ws.readyState === ws.OPEN) {
              ws.send(JSON.stringify({ type: 'script:error', error: err.message }));
            }
            this.scriptClients.delete(msg.subSystemId);
            ws.subSystemId = null;
          },
          // onClose
          (code) => {
             if (ws.readyState === ws.OPEN) {
              ws.send(JSON.stringify({ type: 'script:exit', code }));
            }
            this.scriptClients.delete(msg.subSystemId);
            ws.subSystemId = null;
          }
        );

      } else if (msg.action === 'script:stdin' && msg.data) {
        if (ws.subSystemId) {
          this.interactiveScriptRunner.write(ws.subSystemId, msg.data);
        } else {
          logger.warn('Received script:stdin from client with no active script session');
        }
      }

    } catch (error) {
      logger.warn('Failed to parse WebSocket message:', { message: message.toString(), error: error.message });
    }
  }
}

// Export a singleton instance
module.exports = new WebSocketService();