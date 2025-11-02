const BaseRepository = require('./BaseRepository');
const User = require('../domains/User');

class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  async findByUsername(username) {
    return this.findOne({ username: username.toLowerCase() }, '+password');
  }
}

module.exports = new UserRepository();