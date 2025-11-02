const spawn = require("cross-spawn");
const logger = require("../../../config/loggerConfig");

/**
 * Manages streaming raw logs from spawned `pm2 logs --raw` processes.
 * This class handles multiple clients subscribing to the same log stream.
 */
class StreamingLogManager {
  constructor() {
    this.processes = new Map(); // key: pm2_name, value: { child: ChildProcess, clients: Set<WebSocket> }
    logger.info("StreamingLogManager initialized.");
  }

  /**
   * Subscribes a WebSocket client to a specific PM2 log stream.
   * @param {WebSocket} ws
   * @param {string} pm2_name
   */
  subscribe(ws, pm2_name) {
    // Unsubscribe from any previous log stream
    this.unsubscribe(ws);

    ws.pm2_name = pm2_name;

    if (!this.processes.has(pm2_name)) {
      this.#startProcess(pm2_name);
    }

    this.processes.get(pm2_name).clients.add(ws);
    logger.info(`WebSocket client subscribed to raw log stream [${pm2_name}]`);
  }

  /**
   * Unsubscribes a WebSocket client from its current log stream.
   * @param {WebSocket} ws
   */
  unsubscribe(ws) {
    const pm2_name = ws.pm2_name;

    if (pm2_name && this.processes.has(pm2_name)) {
      const proc = this.processes.get(pm2_name);
      proc.clients.delete(ws);
      logger.info(`WebSocket client unsubscribed from [${pm2_name}]`);

      if (proc.clients.size === 0) {
        logger.info(`Stopping log stream for [${pm2_name}] (no clients).`);
        proc.child.kill("SIGKILL"); // Force kill the `pm2 logs` process
        this.processes.delete(pm2_name);
      }
    }
    ws.pm2_name = null;
  }

  /**
   * Spawns a new `pm2 logs --raw` process.
   * @param {string} pm2_name
   */
  #startProcess(pm2_name) {
    try {
      logger.info(`Spawning raw log stream: 'pm2 logs ${pm2_name} --raw'`);
      const child = spawn("pm2", ["logs", pm2_name, "--raw"], {
        windowsHide: true,
      });

      const proc = { child, clients: new Set() };
      this.processes.set(pm2_name, proc);

      child.stdout.on("data", (data) => {
        this.#broadcast(pm2_name, "log:out", data);
      });

      child.stderr.on("data", (data) => {
        // `pm2 logs` can sometimes output control messages to stderr
        // We'll pipe it as 'log:err' regardless
        this.#broadcast(pm2_name, "log:err", data);
      });

      child.on("close", (code) => {
        logger.warn(
          `Log stream process for [${pm2_name}] closed with code ${code}.`
        );
        this.#broadcast(
          pm2_name,
          "log:err",
          `\n--- Log stream disconnected (code ${code}) ---\n`
        );
        this.processes.delete(pm2_name);
      });

      child.on("error", (err) => {
        logger.error(`Log stream process for [${pm2_name}] failed:`, {
          error: err.message,
        });
        this.#broadcast(
          pm2_name,
          "log:err",
          `\n--- Log stream failed: ${err.message} ---\n`
        );
        this.processes.delete(pm2_name);
      });
    } catch (spawnError) {
      logger.error(`Failed to spawn log stream for [${pm2_name}]:`, {
        error: spawnError.message,
      });
    }
  }

  /**
   * Broadcasts log data to all clients subscribed to a specific pm2_name.
   * @param {string} pm2_name
   * @param {string} type
   * @param {Buffer} data
   */
  #broadcast(pm2_name, type, data) {
    const payload = JSON.stringify({ type, data: data.toString() });

    if (this.processes.has(pm2_name)) {
      const proc = this.processes.get(pm2_name);
      for (const ws of proc.clients) {
        if (ws.readyState === ws.OPEN) {
          ws.send(payload, (err) => {
            if (err) {
              logger.warn(
                `Failed to send raw log to client for [${pm2_name}]`,
                { error: err.message }
              );
            }
          });
        }
      }
    }
  }
}

module.exports = StreamingLogManager;
