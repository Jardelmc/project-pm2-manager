const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../../.env") });

const environmentConfig = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT, 10) || 3001,
  HOST: process.env.HOST || "localhost",
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '365d',
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
};

const requiredVariables = [
  "MONGODB_URI",
  "JWT_SECRET",
];

const missingVariables = requiredVariables.filter(
  (variable) => !environmentConfig[variable]
);

if (missingVariables.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingVariables.join(", ")}`
  );
}

module.exports = environmentConfig;