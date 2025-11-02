import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Grid, Paper, Button, CircularProgress, Alert, Stack, Tooltip, IconButton } from "@mui/material";
import { FiTerminal } from 'react-icons/fi';
import api from '../../utils/api';
import NewApplicationModal from '../../components/modals/NewApplicationModal';
import { formatBytes } from '../../utils/formatBytes';

// Helper function to format uptime (from ms)
const formatUptime = (ms) => {
  if (!ms || ms === 0) return "0s";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let str = "";
  if (days > 0) str += `${days}d `;
  if (hours > 0) str += `${hours}h `;
  if (minutes > 0) str += `${minutes}m `;
  if (seconds > 0 || str === "") str += `${seconds}s`;
  return str.trim();
};

// Helper map for cell colors
const getStatusColor = (status) => {
  const upperStatus = (status || 'unknown').toUpperCase();
  switch (upperStatus) {
    // Success (Green)
    case 'RUNNING':
    case 'ONLINE':
    case 'SUCCESS':
      return 'success.main';
    // Error (Red)
    case 'ERRORED':
    case 'FAILED':
      return 'error.main';
    // Stopped (Grey)
    case 'STOPPED':
    case 'UNKNOWN':
      return 'grey.500';
    // Info (Blue) - In-progress states
    case 'PENDING':
    case 'CLONING':
    case 'INSTALLING':
    case 'BUILDING':
    case 'STARTING':
    case 'LAUNCHING':
      return 'info.main';
    // Warning (Orange/Yellow)
    case 'STOPPING':
    case 'WAITING RESTART':
      return 'warning.main';
    // Default
    default:
      return 'grey.500';
  }
};

function ApplicationListPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/applications');
      if (data.success) {
        setApplications(data.data);
      } else {
        setError(data.error || 'Failed to fetch applications');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao buscar dados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleCreated = (newApp) => {
    fetchApplications();
    navigate(`/applications/${newApp._id}`);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Aplicações
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Gerencie seus containers de aplicação.
          </Typography>
        </Box>
        <Button variant="contained" size="large" onClick={() => setIsModalOpen(true)}>
          Nova Aplicação
        </Button>
      </Box>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      )}
      
      {error && (
         <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      )}

      {!loading && !error && (
        <Grid container spacing={3}>
          {applications.length > 0 ? (
            applications.map((app) => (
              <Grid item xs={12} md={12} lg={6} key={app._id}>
                <Paper 
                  sx={{ 
                    p: 3, 
                    borderRadius: 3, 
                    height: '100%', 
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                  elevation={1}
                >
                  {/* Card Header */}
                  <Box 
                    sx={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'flex-start',
                      mb: 1
                    }}
                  >
                    <Box sx={{ flexGrow: 1, cursor: 'pointer' }} onClick={() => navigate(`/applications/${app._id}`)}>
                      <Typography variant="h6" fontWeight={600}>{app.name}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {app.description}
                      </Typography>
                    </Box>
                    <Tooltip title="Visualizar Logs Consolidados">
                      <span>
                        <IconButton 
                          onClick={() => navigate(`/applications/${app._id}/logs`)}
                          disabled={!app.subsystems || app.subsystems.length === 0}
                        >
                          <FiTerminal />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                  
                  {/* Sub-system cells */}
                  <Typography variant="body2" fontWeight={500} color="text.secondary" sx={{ mb: 1.5, textTransform: 'uppercase', fontSize: '0.75rem' }}>
                    Sub-sistemas ({app.subsystems?.length || 0})
                  </Typography>
                  
                  <Box 
                    sx={{
                      flexGrow: 1,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 1,
                      alignContent: 'flex-start',
                      minHeight: '60px',
                      borderRadius: 2, 
                      bgcolor: 'background.default',
                      p: 1.5,
                      cursor: 'pointer'
                    }}
                    onClick={() => navigate(`/applications/${app._id}`)}
                  >
                    {app.subsystems && app.subsystems.length > 0 ? (
                      app.subsystems.map((sub) => (
                        <Tooltip
                          key={sub._id}
                          arrow
                          title={
                            <Box sx={{ p: 0.5 }}>
                              <Typography variant="body2" fontWeight={600}>{sub.name}</Typography>
                              <Typography variant="caption" display="block">
                                Status: <strong>{sub.pm2?.status || 'UNKNOWN'}</strong>
                              </Typography>
                              <Typography variant="caption" display="block">
                                CPU: <strong>{sub.pm2?.monit?.cpu || 0} %</strong>
                              </Typography>
                              <Typography variant="caption" display="block">
                                Memória: <strong>{formatBytes(sub.pm2?.monit?.memory || 0)}</strong>
                              </Typography>
                              <Typography variant="caption" display="block">
                                Uptime: <strong>{formatUptime(sub.pm2?.uptime || 0)}</strong>
                              </Typography>
                              <Typography variant="caption" display="block">
                                Restarts: <strong>{sub.pm2?.restart_time || 0}</strong>
                              </Typography>
                            </Box>
                          }
                        >
                          <Box
                            sx={{
                              width: 32,
                              height: 32,
                              borderRadius: '4px',
                              backgroundColor: getStatusColor(sub.pm2?.status),
                              transition: 'transform 0.1s ease-in-out',
                              '&:hover': {
                                transform: 'scale(1.1)',
                                zIndex: 1
                              }
                            }}
                          />
                        </Tooltip>
                      ))
                    ) : (
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                        <Typography variant="body2" color="text.secondary">
                          Nenhum sub-sistema importado.
                        </Typography>
                      </Box>
                    )}
                  </Box>

                </Paper>
              </Grid>
            ))
          ) : (
            <Grid item xs={12}>
               <Paper sx={{ p: 4, borderRadius: 3, textAlign: 'center' }} variant="outlined">
                 <Typography color="text.secondary">Nenhuma aplicação cadastrada.</Typography>
               </Paper>
            </Grid>
          )}
        </Grid>
      )}
      
      <NewApplicationModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
      />
    </Box>
  );
}

export default ApplicationListPage;