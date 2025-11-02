const asyncHandler = require('../../utils/asyncHandler');
const AuthService = require('../../core/services/AuthService');
const { loginSchema } = require('../validators/authSchemas');
const ApiError = require('../../utils/ApiError');

class AuthController {
  login = asyncHandler(async (req, res) => {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      throw ApiError.badRequest(error.details.map((d) => d.message).join(', '));
    }

    const { token, user } = await AuthService.login(value.username, value.password);
    res.status(200).json({ success: true, data: { token, user } });
  });
}

module.exports = new AuthController();