const BaseRepository = require('./BaseRepository');
const Setting = require('../domains/Setting');

class SettingRepository extends BaseRepository {
  constructor() {
    super(Setting);
  }

  async findByKey(key) {
    return this.findOne({ key });
  }

  async set(key, value) {
    return this.model.findOneAndUpdate(
      { key },
      { $set: { value } },
      { new: true, upsert: true, runValidators: true }
    );
  }
}

module.exports = new SettingRepository();