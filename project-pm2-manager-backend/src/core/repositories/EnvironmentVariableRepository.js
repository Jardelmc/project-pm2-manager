const BaseRepository = require('./BaseRepository');
const EnvironmentVariable = require('../domains/EnvironmentVariable');
const logger = require('../../config/loggerConfig');
// Importar o logger

class EnvironmentVariableRepository extends BaseRepository {
  constructor() {
    super(EnvironmentVariable);
  }

  async findBySubSystem(subSystemId) {
    return this.model.find({ subsystem: subSystemId }).sort({ key: 1 });
  }

  async bulkUpdate(subSystemId, variables) {
    await this.model.deleteMany({ subsystem: subSystemId });
    // FIX: Adicionar camada final de sanitização para garantir que 'value' seja sempre uma string.
    const varsToInsert = variables.map(v => ({
      key: v.key,
      value: v.value == null ? '' : String(v.value), // Garante que null/undefined se tornem ''
      is_from_example: v.is_from_example || false,
      subsystem: subSystemId
    }));
    if (varsToInsert.length > 0) {
      // Log para depuração final
      logger.info(`[Repo] Inserindo ${varsToInsert.length} vars para ${subSystemId}.`);
      const invalidKeys = varsToInsert
        .filter(v => v.value === null || v.value === undefined)
        .map(v => v.key);
      if (invalidKeys.length > 0) {
        logger.error(`[Repo] ERRO FATAL: Tentando inserir valores nulos para as chaves: ${invalidKeys.join(', ')}`);
        // Isso não deve acontecer devido ao String(v.value || '')
      }

      return this.model.insertMany(varsToInsert);
    }
    return [];
  }
}

module.exports = new EnvironmentVariableRepository();