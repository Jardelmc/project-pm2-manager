import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Box, Typography, CircularProgress, Alert, Grid, Button, Paper,
  Stack, ToggleButton, ToggleButtonGroup
} from '@mui/material';
import { FiArrowLeft } from 'react-icons/fi';
import api from '../../utils/api';
import { SubSystemLogPanel } from '../../components/applications/SubSystemLogPanel';

function ApplicationLogViewerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('backend'); // 'backend' or 'frontend'

  const fetchApplication = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/applications/${id}`);
      if (data.success && data.data) {
        setApplication(data.data);
      } else {
        setError(data.error || 'Aplicação não encontrada.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao buscar dados.');
    } 
    
    finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchApplication();
  }, [id, fetchApplication]);

  const handleViewModeChange = (event, newMode) => {
    if (newMode !== null) {
      setViewMode(newMode);
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  if (error) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  if (!application) {
    return null;
  }

  const filteredSubsystems = application.subsystems?.filter(sub => 
    (viewMode === 'backend' && sub.sub_system_type === 'BACKEND') ||
    (viewMode === 'frontend' && sub.sub_system_type === 'FRONTEND')
  ) || [];

  return (
    <Box>
      <Button
        startIcon={<FiArrowLeft />}
        onClick={() => navigate(`/applications/${id}`)}
        sx={{ mb: 2 }}
      >
        Voltar para {application.name}
      </Button>
      
      <Stack 
        direction={{ xs: 'column', sm: 'row' }} 
        justifyContent="space-between" 
        alignItems={{ xs: 'flex-start', sm: 'center' }} 
        spacing={2}
        sx={{ mb: 2 }}
      >
        <Typography variant="h4" fontWeight={700}>
          Logs: {application.name}
        </Typography>
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={handleViewModeChange}
          size="small"
        >
          <ToggleButton value="backend" sx={{ textTransform: 'none', fontWeight: 500 }}>
            Backend Logs
          </ToggleButton>
          <ToggleButton value="frontend" sx={{ textTransform: 'none', fontWeight: 500 }}>
            Frontend Logs
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Visualizando {filteredSubsystems.length || 0} sub-sistemas de {viewMode === 'backend' ? 'backend' : 'frontend'}.
      </Typography>

      <Grid container spacing={3}>
        {filteredSubsystems.length > 0 ? (
          filteredSubsystems.map((sub) => (
            <Grid item xs={12} lg={6} key={sub._id}>
              <SubSystemLogPanel subSystem={sub} />
            </Grid>
          ))
        ) : (
          <Grid item xs={12}>
            <Paper sx={{ p: 4, borderRadius: 3, textAlign: 'center' }} variant="outlined">
              <Typography color="text.secondary">
                Nenhum sub-sistema de {viewMode === 'backend' ? 'backend' : 'frontend'} encontrado para esta aplicação.
              </Typography>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  );
}

export default ApplicationLogViewerPage;