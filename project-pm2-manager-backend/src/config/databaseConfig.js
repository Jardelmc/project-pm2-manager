const mongoose = require('mongoose');
const environmentConfig = require('./environmentConfig');
const logger = require('./loggerConfig');

const connectDatabase = async () => {
  try {
    await mongoose.connect(environmentConfig.MONGODB_URI);
    logger.info('Database connected successfully');
  } catch (error) {
    logger.error('Failed to connect to database', error);
    process.exit(1);
  }
};

module.exports = connectDatabase;