const dotenv = require("dotenv");
const path = require("path");

// Carregar variáveis de ambiente do .env do backend
dotenv.config({ path: path.join(__dirname, ".env") });

const logger = require("./src/config/loggerConfig");
const pm2Startup = require("./src/core/services/pm2/pm2Startup");

/**
 * Este script é executado de forma autônoma para verificar e restaurar
 * processos PM2 salvos, especificamente no Windows, onde o 'startup'
 * não funciona da mesma forma.
 */
(async () => {
  logger.info("Iniciando script de verificação de processos PM2...");
  try {
    // Esta função contém a lógica para verificar o OS (win32)
    // e executar 'pm2 resurrect' se necessário.
    await pm2Startup.restoreSavedProcessesOnWindows();
    logger.info("Script de verificação de processos concluído com sucesso.");
    process.exit(0);
  } catch (error) {
    logger.error("Erro durante a execução do script de verificação de processos:", error);
    process.exit(1);
  }
})();