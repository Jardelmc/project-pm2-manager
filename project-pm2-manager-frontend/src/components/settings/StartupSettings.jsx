import { useState, useEffect } from 'react';
import { 
  Box, Typography, Button, CircularProgress, Alert, Paper, 
  Stack, TextField, Tooltip
} from '@mui/material';
import api from '../../utils/api';
import { FiSave, FiPower, FiCopy, FiDownload, FiSettings, FiTrash2 } from 'react-icons/fi';

export const StartupSettings = ({ setGlobalSuccess, setGlobalError }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null); // 'save', 'unstartup', 'download', 'setup', 'remove'

  useEffect(() => {
    fetchStartupStatus();
  }, []);

  const fetchStartupStatus = async () => {
    setLoading(true);
    setGlobalError(null);
    try {
      const { data } = await api.get('/startup/status');
      if (data.success) {
        setStatus(data.data);
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      setGlobalError(err.response?.data?.error || err.message || 'Falha ao buscar status de startup.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setActionLoading('save');
    setGlobalError(null);
    setGlobalSuccess(null);
    try {
      const { data } = await api.post('/startup/save');
      setGlobalSuccess(data.message || 'Lista de processos salva!');
    } catch (err) {
      setGlobalError(err.response?.data?.error || err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnstartup = async () => {
    if (!window.confirm("Tem certeza que deseja desativar o script de startup?")) return;
    
    setActionLoading('unstartup');
    setGlobalError(null);
    setGlobalSuccess(null);
    try {
      const { data } = await api.post('/startup/unstartup');
      setGlobalSuccess(data.message || 'Startup desativado!');
    } catch (err) {
      setGlobalError(err.response?.data?.error || err.message);
    } finally {
      setActionLoading(null);
    }
  };
  
  const handleInstallerDownload = async () => {
    setActionLoading('download');
    setGlobalError(null);
    setGlobalSuccess(null);
    try {
      const { data } = await api.post('/startup/installer/download');
      setGlobalSuccess(data.data.message || 'pm2-installer baixado e instalado!');
      fetchStartupStatus(); // Refresh status
    } catch (err) {
      setGlobalError(err.response?.data?.error || err.message);
    } finally {
      setActionLoading(null);
    }
  };
  
  const handleInstallerAction = async (action) => {
    const actionMap = {
      'setup': "Instalar Serviço (pm2 run setup)",
      'remove': "Remover Serviço (pm2 run remove)"
    };
    
    if (action === 'remove' && !window.confirm("Tem certeza que deseja remover o serviço do PM2 do Windows?")) {
      return;
    }

    setActionLoading(action);
    setGlobalError(null);
    setGlobalSuccess(null);
    
    try {
      const { data } = await api.post('/startup/installer/action', { action });
      setGlobalSuccess(data.data.message || `Ação '${action}' executada!`);
      fetchStartupStatus(); // Refresh status
    } catch (err) {
      setGlobalError(err.response?.data?.error || err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCopyCommand = () => {
    if (status?.command) {
      navigator.clipboard.writeText(status.command);
      setGlobalSuccess('Comando copiado para a área de transferência!');
    }
  };

  if (loading) {
    return (
      <Paper sx={{ p: 3, borderRadius: 3 }} variant="outlined">
        <Typography variant="h6" fontWeight={600} gutterBottom>
          PM2 Startup & Save
        </Typography>
        <CircularProgress />
      </Paper>
    );
  }

  if (!status) {
    return null; // Error already handled by parent
  }

  return (
    <Paper sx={{ p: 3, borderRadius: 3 }} variant="outlined">
      <Typography variant="h6" fontWeight={600} gutterBottom>
        PM2 Startup & Save
      </Typography>
      
      {/* == LINUX / MACOS View == */}
      {status.platform !== 'windows' && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Configure o PM2 para reiniciar automaticamente após um reboot do servidor (Linux/macOS).
          </Typography>
          <Typography variant="body1" fontWeight={500} sx={{ mb: 1 }}>
            1. Comando de Ativação
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Copie e execute o comando abaixo no terminal do seu servidor (geralmente como root ou sudo) para ativar o startup.
          </Typography>
          
          <Stack direction="row" spacing={1} alignItems="center">
            <TextField
              label="Comando de Startup"
              value={status.command || 'Erro ao carregar comando.'}
              fullWidth
              variant="filled"
              error={status.command === 'Erro'}
              InputProps={{
                readOnly: true,
              }}
              helperText={status.command === 'Erro' ? status.full_output : ''}
            />
            <Tooltip title="Copiar Comando">
              <span>
                <Button
                  variant="outlined"
                  onClick={handleCopyCommand}
                  startIcon={<FiCopy />}
                  sx={{ minWidth: 'auto', p: '15px' }}
                  disabled={status.command === 'Erro'}
                />
              </span>
            </Tooltip>
          </Stack>
          
          <Typography variant="body1" fontWeight={500} sx={{ mt: 3, mb: 1 }}>
            2. Salvar Processos
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Clique para salvar a lista de processos atual. O script de startup irá restaurar esta lista salva.
          </Typography>
          
          <Stack direction="row" spacing={2} alignItems="center">
            <Button 
              variant="contained" 
              size="large"
              disabled={!!actionLoading}
              onClick={handleSave}
              startIcon={actionLoading === 'save' ? <CircularProgress size={20} color="inherit" /> : <FiSave />}
            >
              Salvar Lista (pm2 save)
            </Button>
            
            <Button 
              variant="outlined" 
              color="error"
              size="large"
              disabled={!!actionLoading}
              onClick={handleUnstartup}
              startIcon={actionLoading === 'unstartup' ? <CircularProgress size={20} color="inherit" /> : <FiPower />}
            >
              Desativar Startup
            </Button>
          </Stack>
        </>
      )}
      
      {/* == WINDOWS View == */}
      {status.platform === 'windows' && (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            {status.full_output}
          </Alert>
          
          <Typography variant="body1" fontWeight={500} sx={{ mt: 3, mb: 1 }}>
            1. Gerenciamento do Serviço (pm2-installer)
          </Typography>
          
          {!status.isInstalled ? (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                O `pm2-installer` não foi encontrado no diretório de ferramentas. Baixe e instale-o para continuar.
                (Irá instalar em: `[Seu Workspace]/_tools/pm2-installer`)
              </Typography>
              <Button
                variant="contained"
                size="large"
                onClick={handleInstallerDownload}
                disabled={!!actionLoading}
                startIcon={actionLoading === 'download' ? <CircularProgress size={20} color="inherit" /> : <FiDownload />}
              >
                Baixar & Instalar pm2-installer
              </Button>
            </>
          ) : (
             <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                O `pm2-installer` foi detectado. Use os botões abaixo para gerenciar o serviço do Windows.
              </Typography>
              <Stack direction="row" spacing={2} alignItems="center">
                 <Button 
                  variant="contained" 
                  size="large"
                  color="success"
                  disabled={!!actionLoading}
                  onClick={() => handleInstallerAction('setup')}
                  startIcon={actionLoading === 'setup' ? <CircularProgress size={20} color="inherit" /> : <FiSettings />}
                >
                  Instalar Serviço (setup)
                </Button>
                <Button 
                  variant="outlined" 
                  color="error"
                  size="large"
                  disabled={!!actionLoading}
                  onClick={() => handleInstallerAction('remove')}
                  startIcon={actionLoading === 'remove' ? <CircularProgress size={20} color="inherit" /> : <FiTrash2 />}
                >
                  Remover Serviço (remove)
                </Button>
              </Stack>
             </>
          )}

          <Typography variant="body1" fontWeight={500} sx={{ mt: 3, mb: 1 }}>
            2. Salvar Processos
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Clique para salvar a lista de processos atual. O serviço do Windows irá restaurar esta lista salva.
          </Typography>
          
          <Button 
            variant="contained" 
            size="large"
            disabled={!!actionLoading}
            onClick={handleSave}
            startIcon={actionLoading === 'save' ? <CircularProgress size={20} color="inherit" /> : <FiSave />}
          >
            Salvar Lista (pm2 save)
          </Button>
        </>
      )}
    </Paper>
  );
};