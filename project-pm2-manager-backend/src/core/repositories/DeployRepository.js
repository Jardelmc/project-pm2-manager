const BaseRepository = require('./BaseRepository');
const Deploy = require('../domains/Deploy');

class DeployRepository extends BaseRepository {
  constructor() {
    super(Deploy);
  }
}

module.exports = new DeployRepository();