const SubSystemRepository = require('../repositories/SubSystemRepository');
const PM2Service = require('./PM2Service');
const logger = require('../../config/loggerConfig');

/**
 * Este serviço centraliza a lógica de controle em massa (start/stop/restart)
 * para sub-sistemas, permitindo a filtragem (ex: global ou por aplicação).
 */
class BulkControlService {

  /**
   * Para (stop) todos os sub-sistemas que correspondem a um filtro.
   * Apenas atua em sub-sistemas que já tiveram pelo menos um deploy.
   * @param {Object} filter - Filtro Mongoose (ex: {} para todos, { application: id } para uma app)
   */
  async stopAll(filter = {}) {
    logger.info('Executando BulkControlService.stopAll', { filter });
    
    // Adiciona o filtro para apenasSistemas que já tiveram deploy
    const query = {
      ...filter,
      last_deploy: { $ne: null }
    };

    const subsystems = await SubSystemRepository.findAll(query, { limit: 9999 });
    
    if (!subsystems.data || subsystems.data.length === 0) {
      logger.info('Nenhum sub-sistema implantado encontrado para parar.', { filter });
      return [];
    }

    const pm2Names = subsystems.data.map(s => s.pm2_name);
    const results = await Promise.allSettled(
      pm2Names.map(name => PM2Service.stop(name))
    );
    
    // Atualiza o status no DB
    await SubSystemRepository.model.updateMany(
      { pm2_name: { $in: pm2Names } },
      { $set: { status: 'STOPPED' } }
    );
    
    logger.info('BulkControlService.stopAll completo.', { filter });
    return results;
  }

  /**
   * Reinicia (restart) todos os sub-sistemas que correspondem a um filtro.
   * Apenas atua em sub-sistemas que já tiveram pelo menos um deploy.
   * (Isso também iniciará processos parados)
   * @param {Object} filter - Filtro Mongoose (ex: {} para todos, { application: id } para uma app)
   */
  async restartAll(filter = {}) {
    logger.info('Executando BulkControlService.restartAll', { filter });

    // Adiciona o filtro para apenas sistemas que já tiveram deploy
    const query = {
      ...filter,
      last_deploy: { $ne: null }
    };

    const subsystems = await SubSystemRepository.findAll(query, { limit: 9999 });
    
    if (!subsystems.data || subsystems.data.length === 0) {
      logger.info('Nenhum sub-sistema implantado encontrado para reiniciar.', { filter });
      return [];
    }
    
    const pm2Names = subsystems.data.map(s => s.pm2_name);
    const results = await Promise.allSettled(
      pm2Names.map(name => PM2Service.restart(name))
    );

    // Atualiza o status no DB (otimista)
    await SubSystemRepository.model.updateMany(
      { pm2_name: { $in: pm2Names } },
      { $set: { status: 'RUNNING' } }
    );

    logger.info('BulkControlService.restartAll completo.', { filter });
    return results;
  }
}

module.exports = new BulkControlService();