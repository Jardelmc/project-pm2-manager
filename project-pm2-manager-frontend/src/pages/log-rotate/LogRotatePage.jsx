import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Grid,
  TextField,
  FormControlLabel,
  Checkbox,
  Stack,
} from '@mui/material';
import api from '../../utils/api';

const defaultConfig = {
  rotate_interval: '0 0 * * *',
  max_size: '10M',
  retain: '30',
  compress: false,
  date_format: 'YYYY-MM-DD_HH-mm-ss',
};

function LogRotatePage() {
  const [status, setStatus] = useState({ installed: false, config: null });
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [installLoading, setInstallLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // Local form state
  const [config, setConfig] = useState(defaultConfig);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/log-rotate');
      if (data.success) {
        setStatus(data.data);
        if (data.data.installed && data.data.config) {
          setConfig(data.data.config);
        } else {
          setConfig(defaultConfig);
        }
      } else {
        throw new Error(data.error || 'Falha ao buscar status.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleInstall = async () => {
    setInstallLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await api.post('/log-rotate/install');
      if (data.success) {
        setSuccess('pm2-logrotate instalado com sucesso! Buscando status...');
        await fetchStatus();
      } else {
        throw new Error(data.error || 'Falha ao instalar.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setInstallLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        ...config,
        // Ensure values are strings as expected by pm2 set
        retain: String(config.retain),
        compress: String(config.compress),
      };
      const { data } = await api.put('/log-rotate/config', payload);
      if (data.success) {
        setSuccess('Configuração salva com sucesso!');
        setStatus(data.data);
        if (data.data.installed && data.data.config) {
          setConfig(data.data.config);
        }
      } else {
        throw new Error(data.error || 'Falha ao salvar.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Gerenciador de Log Rotate
      </Typography>

      {error && <Alert severity="error" sx={{ my: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ my: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      {!status.installed ? (
        <Paper sx={{ p: 4, borderRadius: 3 }} variant="outlined">
          <Typography variant="h6" gutterBottom>
            pm2-logrotate Não Instalado
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            O módulo `pm2-logrotate` não foi detectado nos processos do PM2.
            Este módulo é necessário para gerenciar a rotação de logs automaticamente.
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={handleInstall}
            disabled={installLoading}
          >
            {installLoading ? <CircularProgress size={26} color="inherit" /> : 'Instalar pm2-logrotate'}
          </Button>
        </Paper>
      ) : (
        <Box component="form" onSubmit={handleSave}>
          <Alert severity="success" sx={{ mb: 3 }}>
            pm2-logrotate está instalado e ativo.
          </Alert>
          <Paper sx={{ p: 3, borderRadius: 3 }} variant="outlined">
            <Typography variant="h6" fontWeight={600} gutterBottom>
              Configuração
            </Typography>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  name="max_size"
                  label="Tamanho Máximo (ex: 10M, 1G)"
                  value={config.max_size}
                  onChange={handleChange}
                  fullWidth
                  variant="filled"
                  helperText="Tamanho máximo antes da rotação."
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  name="retain"
                  label="Reter Arquivos (Número)"
                  type="number"
                  value={config.retain}
                  onChange={handleChange}
                  fullWidth
                  variant="filled"
                  helperText="Número de arquivos de log antigos a manter."
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  name="rotate_interval"
                  label="Intervalo de Rotação (Cron)"
                  value={config.rotate_interval}
                  onChange={handleChange}
                  fullWidth
                  variant="filled"
                  helperText="Padrão Cron para forçar a rotação (ex: '0 0 * * *' para diário)."
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  name="date_format"
                  label="Formato da Data"
                  value={config.date_format}
                  onChange={handleChange}
                  fullWidth
                  variant="filled"
                  helperText="Formato (moment.js) para o nome do arquivo."
                />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Checkbox
                      name="compress"
                      checked={!!config.compress}
                      onChange={handleChange}
                    />
                  }
                  label="Comprimir logs rotacionados (gzip)"
                />
              </Grid>
            </Grid>
          </Paper>
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={saveLoading}
            sx={{ mt: 3 }}
          >
            {saveLoading ? <CircularProgress size={26} color="inherit" /> : 'Salvar Configuração'}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default LogRotatePage;