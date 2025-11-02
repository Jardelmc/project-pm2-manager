const logger = require('../../config/loggerConfig');
const ApiError = require('../../utils/ApiError');

const errorHandlerMiddleware = (err, req, res, next) => {
  if (err instanceof ApiError) {
    logger.warn(`ApiError: ${err.statusCode} - ${err.message}`, { path: req.path });
    return res.status(err.statusCode).json({ success: false, error: err.message });
  }

  if (err.name === 'ValidationError') {
    logger.warn(`Mongoose ValidationError: ${err.message}`, { path: req.path });
    return res.status(400).json({ success: false, error: err.message });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `Duplicate field value: ${field}. Please use another value.`;
    logger.warn(`Mongoose DuplicateKeyError: ${message}`, { path: req.path, field });
    return res.status(409).json({ success: false, error: message });
  }

  logger.error('Unhandled Error:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });
  
  return res.status(500).json({ success: false, error: 'An unexpected internal server error occurred.' });
};

module.exports = errorHandlerMiddleware;