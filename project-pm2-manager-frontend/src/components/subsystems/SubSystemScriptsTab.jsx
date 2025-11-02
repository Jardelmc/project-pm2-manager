import { useState } from 'react';
import {
  Box, Typography, Button, Paper, CircularProgress, Stack, Alert,
  FormControl, InputLabel, Select, MenuItem, TextField
} from '@mui/material';
import { FiPlay, FiSend, FiSquare } from 'react-icons/fi';
import { useSubSystemScripts } from '../../hooks/subsystems/useSubSystemScripts';

export const SubSystemScriptsTab = ({ subSystem, tabValue }) => {
  const {
    scripts,
    selectedScript,
    setSelectedScript,
    fetchLoading,
    isRunning,
    logs,
    error,
    setError,
    handleRunScript,
    handleSendInput,
    handleStopScript // Added from hook
  } = useSubSystemScripts(subSystem._id, tabValue);

  const [stdin, setStdin] = useState('');

  const onSendStdin = (e) => {
    e.preventDefault();
    if (stdin.trim()) {
      handleSendInput(stdin);
      setStdin('');
    }
  };

  if (fetchLoading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box>;
  }
  
  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }} alignItems="center">
        <FormControl fullWidth disabled={isRunning || scripts.length === 0}>
          <InputLabel id="script-select-label">Script do package.json</InputLabel>
          <Select
            labelId="script-select-label"
            value={selectedScript}
            label="Script do package.json"
            onChange={(e) => setSelectedScript(e.target.value)}
          >
            {scripts.length === 0 && (
               <MenuItem value="" disabled>
                 {fetchLoading ? "Carregando..." : "Nenhum script encontrado"}
               </MenuItem>
            )}
            {scripts.map(scriptName => (
              <MenuItem key={scriptName} value={scriptName}>
                npm run {scriptName}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        
        {!isRunning ? (
          <Button
            variant="contained"
            size="large"
            onClick={handleRunScript}
            disabled={isRunning || !selectedScript}
            startIcon={<FiPlay />}
            sx={{ minWidth: 150 }}
          >
            Executar
          </Button>
        ) : (
           <Button
            variant="contained"
            color="error"
            size="large"
            onClick={handleStopScript}
            startIcon={<FiSquare />}
            sx={{ minWidth: 150 }}
          >
            Parar Script
          </Button>
        )}
      </Stack>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Execute scripts definidos no `package.json` do sub-sistema (ex: migrations, setup).
        Isto não usa o PM2.
      </Typography>

      {(logs || isRunning) && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, mt: 2 }}>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            Terminal Interativo
          </Typography>
          
          <Paper sx={{ p: 2, bgcolor: 'background.default', maxHeight: 400, overflowY: 'auto', minHeight: 200, display: 'flex', flexDirection: 'column' }} variant="outlined">
            <Box 
              component="pre" 
              sx={{ 
                margin: 0, 
                whiteSpace: 'pre-wrap', 
                wordBreak: 'break-all', 
                fontSize: '0.875rem', 
                fontFamily: 'monospace',
                flexGrow: 1
              }}
            >
              {logs}
              {isRunning && (
                <CircularProgress size={16} sx={{ ml: 1, verticalAlign: 'middle' }} />
              )}
            </Box>
          </Paper>

          {/* Stdin Input */}
          {isRunning && (
            <Box component="form" onSubmit={onSendStdin} sx={{ mt: 2 }}>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Input (Pressione Enter para enviar)"
                  variant="filled"
                  fullWidth
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  autoFocus
                  sx={{ flexGrow: 1 }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<FiSend />}
                  disabled={!stdin.trim()}
                >
                  Enviar
                </Button>
              </Stack>
            </Box>
          )}
        </Paper>
      )}
    </Box>
  );
};