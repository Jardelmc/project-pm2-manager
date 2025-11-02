import {
  Box, Typography, Button, Paper, CircularProgress, Stack, TextField, IconButton, Tooltip, Alert
} from '@mui/material';
import { FiTrash, FiPlus, FiSave, FiFileText } from 'react-icons/fi';
import { useSubSystemEnv } from '../../hooks/subsystems/useSubSystemEnv';

export const SubSystemEnvTab = ({ subSystem, tabValue }) => {
  const {
    envVars,
    envLoading,
    generateLoading,
    error,
    setError,
    success,
    setSuccess,
    handleSaveEnv,
    handleAddEnvVar,
    handleRemoveEnvVar,
    handleEnvChange,
    handleGenerateEnvFile
  } = useSubSystemEnv(subSystem._id, tabValue);

  if (envLoading && envVars.length === 0) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box>;
  }

  return (
    <Box component="form" onSubmit={(e) => { e.preventDefault(); handleSaveEnv(); }}>
      <Typography variant="h6" fontWeight={600} gutterBottom>
        Variáveis de Ambiente
      </Typography>
      
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
        <Stack spacing={2}>
          {envVars.map((env, index) => (
            <Stack direction="row" spacing={2} key={env._id || index}>
              <TextField
                label="Chave (Key)"
                value={env.key}
                onChange={(e) => handleEnvChange(index, 'key', e.target.value)}
                sx={{ flex: 1 }}
                InputProps={{
                  readOnly: env.is_from_example || env.key === 'PORT',
                }}
                variant="filled"
                helperText={env.key === 'PORT' ? "Gerenciado automaticamente pela Porta" : ""}
              />
              <TextField
                label="Valor (Value)"
                value={env.key === 'PORT' ? subSystem.assigned_port : env.value}
                onChange={(e) => handleEnvChange(index, 'value', e.target.value)}
                sx={{ flex: 2 }}
                variant="filled"
                InputProps={{
                  readOnly: env.key === 'PORT',
                }}
              />
              <Tooltip title="Remover Variável">
                <span>
                  <IconButton onClick={() => handleRemoveEnvVar(index)} sx={{ mt: 1 }} disabled={env.key === 'PORT'}>
                    <FiTrash />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          ))}
        </Stack>
        <Button
          startIcon={<FiPlus />}
          onClick={handleAddEnvVar}
          sx={{ mt: 2 }}
        >
          Adicionar Variável
        </Button>
      </Paper>
      
      <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
        <Button
          type="submit"
          variant="contained"
          size="large"
          startIcon={<FiSave />}
          disabled={envLoading || generateLoading}
        >
          {envLoading ? <CircularProgress size={24} color="inherit" /> : 'Salvar Alterações'}
        </Button>
        <Button
          type="button"
          variant="outlined"
          size="large"
          startIcon={<FiFileText />}
          disabled={envLoading || generateLoading}
          onClick={handleGenerateEnvFile}
        >
          {generateLoading ? <CircularProgress size={24} color="inherit" /> : 'Gerar .env'}
        </Button>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
        'Gerar .env' cria/substitui o arquivo `.env` no diretório do sub-sistema com as variáveis salvas acima.
      </Typography>
    </Box>
  );
};