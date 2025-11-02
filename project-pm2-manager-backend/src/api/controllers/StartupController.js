const asyncHandler = require('../../utils/asyncHandler');
const PM2Service = require('../../core/services/PM2Service');
const InstallerService = require('../../core/services/InstallerService');
const SettingService = require('../../core/services/SettingService');
const ApiError = require('../../utils/ApiError');
const logger = require('../../config/loggerConfig');
const os = require('os');
const fse = require('fs-extra');
const path = require('path');

const installerService = new InstallerService();

class StartupController {
  
  getStartupStatus = asyncHandler(async (req, res) => {
    const platform = os.platform();
    
    if (platform === 'win32') {
      let installerPath = 'N/A';
      let isInstalled = false;
      try {
        installerPath = await SettingService.getToolsPath('pm2-installer');
        isInstalled = await fse.pathExists(path.join(installerPath, 'package.json'));
      } catch (error) {
        logger.warn('Could not check installer status, workspace path likely not set.', { error: error.message });
      }
      
      res.status(200).json({
        success: true,
        data: {
          platform: 'windows',
          isInstalled: isInstalled,
          full_output: "Windows detectado. Use o pm2-installer (abaixo) para gerenciar o serviço."
        }
      });

    } else {
      // Logic for Linux/macOS
      try {
        const { stdout, stderr } = await PM2Service.getStartupCommand();
        const command = stdout || stderr;
        
        if (!command) {
           throw ApiError.internalError('Comando "pm2 startup" não retornou nenhuma saída.');
        }
        
        const lines = command.split('\n').filter(line => line.trim().length > 0);
        const commandToRun = lines[lines.length - 1];

        res.status(200).json({ 
          success: true, 
          data: { 
            platform: platform,
            command: commandToRun,
            full_output: command
          } 
        });
        
      } catch (error) {
         logger.warn(`"pm2 startup" command failed, returning warning to user.`, { error: error.message });
         res.status(200).json({ 
            success: true, 
            data: { 
              platform: platform,
              command: 'Erro',
              full_output: `Falha ao obter comando startup: ${error.message}`
            } 
         });
      }
    }
  });

  runSave = asyncHandler(async (req, res) => {
    try {
      const { stdout } = await PM2Service.save();
      res.status(200).json({ 
        success: true, 
        message: 'Lista de processos salva com sucesso.',
        data: stdout
      });
    } catch (error) {
       logger.error('Failed to run "pm2 save"', { error: error.message });
       throw ApiError.internalError(`Falha ao executar "pm2 save": ${error.message}`);
    }
  });
  
  runUnstartup = asyncHandler(async (req, res) => {
    try {
      const { stdout } = await PM2Service.unstartup();
      res.status(200).json({ 
        success: true, 
        message: 'Startup desativado com sucesso.',
        data: stdout
      });
    } catch (error) {
       logger.error('Failed to run "pm2 unstartup"', { error: error.message });
       
       if (error.message.startsWith('PM2_WINDOWS_UNSUPPORTED')) {
          throw ApiError.badRequest("pm2 unstartup não é suportado no Windows. Use o pm2-installer.");
       }
       throw ApiError.internalError(`Falha ao executar "pm2 unstartup": ${error.message}`);
    }
  });
  
  downloadInstaller = asyncHandler(async (req, res) => {
    const result = await installerService.downloadAndExtract();
    res.status(200).json({ success: true, data: result });
  });

  runInstallerAction = asyncHandler(async (req, res) => {
    const { action } = req.body;
    const result = await installerService.runAction(action);
    res.status(200).json({ success: true, data: result });
  });
}

module.exports = new StartupController();