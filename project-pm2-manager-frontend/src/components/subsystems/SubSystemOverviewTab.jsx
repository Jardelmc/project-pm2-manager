import {
  Box, Typography, Button, Paper, Grid, CircularProgress, Stack, Alert, Chip
} from '@mui/material';
import { FiPlay, FiStopCircle, FiRefreshCw, FiTrash } from 'react-icons/fi';
import { useSubSystemOverview } from '../../hooks/subsystems/useSubSystemOverview';
import { formatBytes } from '../../utils/formatBytes';
import { StatusChip } from './StatusChip';

export const SubSystemOverviewTab = ({ subSystem, tabValue }) => {
  const {
    overview,
    overviewLoading,
    actionLoading,
    error,
    setError,
    handleAction
  } = useSubSystemOverview(subSystem._id, tabValue);

  if (overviewLoading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}><CircularProgress /></Box>;
  }

  return (
    <Grid container spacing={3}>
      {error && (
        <Grid item xs={12}>
          <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>
        </Grid>
      )}
      
      <Grid item xs={12} md={8}>
        <Typography variant="h6" fontWeight={600} gutterBottom>
          Controles do Processo
        </Typography>
        <Paper sx={{ p: 3, borderRadius: 3 }} variant="outlined">
          <Stack direction="row" spacing={2} sx={{ mb: 3 }} flexWrap="wrap">
            <Button
              variant="contained"
              color="success"
              startIcon={<FiPlay />}
              disabled={actionLoading}
              onClick={() => handleAction('start')}
            >
              {actionLoading === 'start' ? <CircularProgress size={24} color="inherit" /> : 'Start'}
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<FiStopCircle />}
              disabled={actionLoading}
              onClick={() => handleAction('stop')}
            >
              {actionLoading === 'stop' ? <CircularProgress size={24} color="inherit" /> : 'Stop'}
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<FiRefreshCw />}
              disabled={actionLoading}
              onClick={() => handleAction('restart')}
            >
              {actionLoading === 'restart' ? <CircularProgress size={24} color="inherit" /> : 'Restart'}
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<FiTrash />}
              disabled={actionLoading}
              onClick={() => handleAction('delete')}
            >
              {actionLoading === 'delete' ? <CircularProgress size={24} color="inherit" /> : 'Delete'}
            </Button>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Gerencie o estado do processo PM2 ({subSystem.pm2_name}).
          </Typography>
        </Paper>
      </Grid>
      <Grid item xs={12} md={4}>
        <Typography variant="h6" fontWeight={600} gutterBottom>
          Status em Tempo Real
        </Typography>
        <Paper sx={{ p: 3, borderRadius: 3 }} variant="outlined">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="body1" fontWeight={500}>Status:</Typography>
            <StatusChip status={overview.status} />
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="body1" fontWeight={500}>CPU:</Typography>
            <Chip label={`${overview.cpu} %`} size="small" />
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body1" fontWeight={500}>Memória:</Typography>
            <Chip label={formatBytes(overview.memory)} size="small" />
          </Box>
        </Paper>
      </Grid>
    </Grid>
  );
};