import {
  Box, Typography, Button, Paper, Grid, CircularProgress, Stack, Alert, FormControlLabel, Checkbox, Tooltip
} from '@mui/material';
import { FiRefreshCw, FiDownload, FiTrash2 } from 'react-icons/fi';
import { useSubSystemLogs } from '../../hooks/subsystems/useSubSystemLogs';
import api from '../../utils/api';
import { useState, useRef, useEffect } from 'react';
import Convert from 'ansi-to-html';

const ansiConverter = new Convert({ newline: true });

export const SubSystemLogsTab = ({ subSystemId, pm2_name, tabValue }) => {
  const {
    logs,
    logsLoading,
    error,
    setError,
    handleFetchLogs,
    autoRefresh,
    setAutoRefresh
  } = useSubSystemLogs(subSystemId, pm2_name, tabValue);
  const [clearLoading, setClearLoading] = useState(null); // 'out', 'err', 'rotated'
  const [downloadLoading, setDownloadLoading] = useState(false);
  // New state for download
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const outLogRef = useRef(null);
  const errLogRef = useRef(null);

  const scrollToBottom = (ref) => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  };

  // Handle auto-scroll and initial-scroll
  useEffect(() => {
    // If auto-refresh is on, always scroll to bottom when logs update
    if (autoRefresh) {
      scrollToBottom(outLogRef);
      scrollToBottom(errLogRef);
    }
  }, [logs, autoRefresh]);

  // Handle initial scroll when tab is opened
  useEffect(() => {
    // When loading finishes and it's the first load
    if (!logsLoading && isInitialLoad && (logs.out_log || logs.err_log)) {
      scrollToBottom(outLogRef);
      scrollToBottom(errLogRef);
      setIsInitialLoad(false); // Mark initial load as done
    }
  }, [logsLoading, isInitialLoad, logs]);

  // Reset initial load state when tab is changed
  useEffect(() => {
    if (tabValue !== 3) {
      setIsInitialLoad(true);
    }
  }, [tabValue]);

  const handleDownload = async () => {
    setDownloadLoading(true);
    setError(null);
    try {
      const response = await api.get(`/subsystems/${subSystemId}/logs/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${pm2_name}-logs.zip`);
      document.body.appendChild(link);
      link.click();
      
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Falha ao baixar logs", err);
      setError('Falha ao baixar os logs. Verifique o console.');
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleClearLog = async (type) => {
    if (!window.confirm(`Tem certeza que deseja apagar o log ${type} atual? Esta ação não pode ser desfeita.`)) return;
    setClearLoading(type);
    setError(null);
    try {
      await api.post(`/subsystems/${subSystemId}/logs/clear-current`, { type });
      handleFetchLogs(); // Refresh logs
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setClearLoading(null);
    }
  };

  const handleClearRotated = async () => {
    if (!window.confirm(`Tem certeza que deseja apagar TODOS os logs antigos rotacionados (.gz)? Esta ação não pode ser desfeita.`)) return;
    setClearLoading('rotated');
    setError(null);
    try {
      const { data } = await api.post(`/subsystems/${subSystemId}/logs/clear-rotated`);
      alert(data.message || 'Logs antigos apagados.');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setClearLoading(null);
    }
  };

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      
      <Stack direction="row" spacing={2} sx={{ mb: 3 }} alignItems="center" flexWrap="wrap">
        <Button
          variant="contained"
          onClick={handleFetchLogs}
          disabled={logsLoading || autoRefresh}
          startIcon={<FiRefreshCw />}
        >
          {logsLoading ? <CircularProgress size={24} color="inherit" /> : 'Carregar Logs'}
        </Button>
        <FormControlLabel
          control={
            <Checkbox 
              checked={autoRefresh} 
              onChange={(e) => setAutoRefresh(e.target.checked)} 
              disabled={logsLoading}
            />
          }
          label="Streaming em Tempo Real"
        />
        <Button
          variant="outlined"
          onClick={handleDownload}
          disabled={downloadLoading}
          startIcon={downloadLoading ? <CircularProgress size={20} color="inherit" /> : <FiDownload />}
        >
          Download Logs (.zip)
        </Button>
        <Button
          variant="outlined"
          color="error"
          onClick={handleClearRotated}
          disabled={!!clearLoading}
          startIcon={clearLoading === 'rotated' ? <CircularProgress size={20} color="inherit" /> : <FiTrash2 />}
        >
          Apagar Logs Antigos (.gz)
        </Button>
      </Stack>

      {logsLoading && !logs.out_log ?
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box> : (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
              <Typography variant="h6" fontWeight={600}>
                Output Log (out.log)
              </Typography>
              <Tooltip title="Limpar este arquivo de log atual. Não afeta logs antigos (.gz).">
                <span>
                  <Button
                    size="small"
                    color="error"
                    startIcon={clearLoading === 'out' ? <CircularProgress size={16} color="inherit" /> : <FiTrash2 />}
                    onClick={() => handleClearLog('out')}
                    disabled={!!clearLoading}
                  >
                    Limpar Log Atual
                  </Button>
                </span>
              </Tooltip>
            </Stack>
            <Paper ref={outLogRef} sx={{ p: 2, bgcolor: 'background.default', maxHeight: 400, overflowY: 'auto' }} variant="outlined">
              <Box 
                component="pre" 
                sx={{ 
                  margin: 0, 
                  whiteSpace: 'pre-wrap', 
                  wordBreak: 'break-all', 
                  fontSize: '0.875rem', 
                  fontFamily: 'monospace',
                  bgcolor: (theme) => theme.palette.mode === 'dark' ? '#000' : '#FFF',
                  color: (theme) => theme.palette.mode === 'dark' ? '#FFF' : '#000',
                  borderRadius: 1,
                  p: 1
                }}
                dangerouslySetInnerHTML={{
                  __html: ansiConverter.toHtml(logs.out_log || 'Nenhum log de output encontrado.')
                }}
              />
            </Paper>
          </Grid>
          <Grid item xs={12}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
              <Typography variant="h6" fontWeight={600}>
                Error Log (error.log)
              </Typography>
              <Tooltip title="Limpar este arquivo de log atual. Não afeta logs antigos (.gz).">
                 <span>
                  <Button
                    size="small"
                    color="error"
                    startIcon={clearLoading === 'err' ? <CircularProgress size={16} color="inherit" /> : <FiTrash2 />}
                    onClick={() => handleClearLog('err')}
                    disabled={!!clearLoading}
                  >
                    Limpar Log Atual
                  </Button>
                </span>
              </Tooltip>
            </Stack>
            <Paper ref={errLogRef} sx={{ p: 2, bgcolor: 'background.default', maxHeight: 400, overflowY: 'auto' }} variant="outlined">
              <Box 
                component="pre" 
                sx={{ 
                  margin: 0, 
                  whiteSpace: 'pre-wrap', 
                  wordBreak: 'break-all', 
                  fontSize: '0.875rem', 
                  fontFamily: 'monospace',
                  bgcolor: (theme) => theme.palette.mode === 'dark' ? '#000' : '#FFF',
                  color: (theme) => theme.palette.mode === 'dark' ? '#FFF' : '#000',
                  borderRadius: 1,
                  p: 1
                }}
                dangerouslySetInnerHTML={{
                  __html: ansiConverter.toHtml(logs.err_log || 'Nenhum log de erro encontrado.')
                }}
              />
            </Paper>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};