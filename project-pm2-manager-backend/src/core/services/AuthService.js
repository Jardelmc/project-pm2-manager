const UserRepository = require('../repositories/UserRepository');
const HashUtil = require('../../utils/hashUtil');
const JWTUtil = require('../../utils/jwtUtil');
const ApiError = require('../../utils/ApiError');

class AuthService {
  async login(username, password) {
    const user = await UserRepository.findByUsername(username);
    if (!user) {
      throw ApiError.unauthorized('Invalid credentials');
    }

    const isMatch = await HashUtil.comparePassword(password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid credentials');
    }

    const payload = {
      id: user._id,
      username: user.username,
      role: user.role,
    };
    
    const token = JWTUtil.generateToken(payload);
    
    // Explicitly remove password before returning
    const userResponse = user.toObject();
    delete userResponse.password;

    return { token, user: userResponse };
  }
}

module.exports = new AuthService();