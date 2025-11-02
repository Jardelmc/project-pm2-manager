const jwt = require('jsonwebtoken');
const environmentConfig = require('../config/environmentConfig');

class JWTUtil {
  static generateToken(payload) {
    return jwt.sign(payload, environmentConfig.JWT_SECRET, {
      expiresIn: environmentConfig.JWT_EXPIRES_IN,
    });
  }

  static verifyToken(token) {
    return jwt.verify(token, environmentConfig.JWT_SECRET);
  }
}

module.exports = JWTUtil;