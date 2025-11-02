const BaseRepository = require('./BaseRepository');
const Application = require('../domains/Application');

class ApplicationRepository extends BaseRepository {
  constructor() {
    super(Application);
  }
}

module.exports = new ApplicationRepository();