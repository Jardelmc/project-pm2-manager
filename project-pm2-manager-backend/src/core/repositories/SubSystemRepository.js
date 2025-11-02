const BaseRepository = require('./BaseRepository');
const SubSystem = require('../domains/SubSystem');

class SubSystemRepository extends BaseRepository {
  constructor() {
    super(SubSystem);
  }

  async findByPm2Name(pm2Name) {
    return this.findOne({ pm2_name: pm2Name });
  }
}

module.exports = new SubSystemRepository();