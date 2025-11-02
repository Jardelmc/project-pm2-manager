import {
  Box, Typography, Button, Paper, CircularProgress, Stack, Checkbox, FormControlLabel, Alert
} from '@mui/material';
import { useSubSystemDeploy } from '../../hooks/subsystems/useSubSystemDeploy';
import { StatusChip } from './StatusChip';

export const SubSystemDeployTab = ({ subSystem, tabValue }) => {
  const {
    deploy,
    deployLoading,
    pullChanges,
    setPullChanges,
    error,
    setError,
    handleStartDeploy,
    isDeployRunning
  } = useSubSystemDeploy(subSystem, tabValue);

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }} alignItems="flex-start">
        <Button
          variant="contained"
          size="large"
          onClick={handleStartDeploy}
          disabled={deployLoading || isDeployRunning}
        >
          {deployLoading || isDeployRunning ?
            <CircularProgress size={26} color="inherit" /> : 'Iniciar Novo Deploy'}
        </Button>

        {subSystem.import_type === 'GIT' && (
          <FormControlLabel
            control={
              <Checkbox
                checked={pullChanges}
                onChange={(e) => setPullChanges(e.target.checked)}
                disabled={deployLoading || isDeployRunning}
              />
            }
            label="Atualizar com 'git pull' (Requer workspace limpo)"
          />
        )}
      </Stack>

      {deployLoading && !deploy && <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box>}

      {deploy && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            Deploy: {deploy._id} (Status: <StatusChip status={deploy.status} />)
          </Typography>
          <Paper sx={{ p: 2, bgcolor: 'background.default', maxHeight: 400, overflowY: 'auto' }} variant="outlined">
            <Box component="pre" sx={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: '0.875rem', fontFamily: 'monospace' }}>
              {deploy.logs}
            </Box>
          </Paper>
        </Paper>
      )}
    </Box>
  );
};