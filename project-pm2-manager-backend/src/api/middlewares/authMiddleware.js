const JWTUtil = require('../../utils/jwtUtil');
const ApiError = require('../../utils/ApiError');
const asyncHandler = require('../../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Authentication token is required');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = JWTUtil.verifyToken(token);
    req.user = { id: decoded.id, username: decoded.username, role: decoded.role };
    next();
  } catch (error) {
    throw ApiError.unauthorized('Invalid or expired token');
  }
});

const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'ADMIN') {
        return next();
    }
    throw ApiError.forbidden('Admin access required');
}

module.exports = { authenticate, isAdmin };