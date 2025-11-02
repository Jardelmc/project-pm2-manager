const http = require("http");
const app = require("./app");
const environmentConfig = require("./config/environmentConfig");
const connectDatabase = require("./config/databaseConfig");
const logger = require("./config/loggerConfig");
const WebSocketService = require("./core/services/WebSocketService");
const PM2Service = require("./core/services/PM2Service");

const startServer = async () => {
  try {
    await connectDatabase();

    if (environmentConfig.NODE_ENV === "production") {
      // On Windows, try to restore saved PM2 processes if daemon is empty
      setTimeout(() => {
        PM2Service.restoreSavedProcessesOnWindows();
      }, 5000);
    }

    const server = http.createServer(app);

    // Initialize WebSocket Service
    WebSocketService.init(server);

    const PORT = environmentConfig.PORT;
    server.listen(PORT, () => {
      logger.info(
        `Server is running on port ${PORT} in ${environmentConfig.NODE_ENV} mode.\nhttp://${environmentConfig.HOST}:${PORT}`
      );
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
