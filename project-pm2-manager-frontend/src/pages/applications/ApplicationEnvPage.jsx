import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Grid, CircularProgress, Alert, Stack, TextField, IconButton, Tooltip,
  Accordion, AccordionSummary, AccordionDetails
} from '@mui/material';
import { FiArrowLeft, FiPlus, FiTrash, FiSave, FiChevronDown, FiChevronsDown, FiChevronsUp } from 'react-icons/fi';
import { useApplicationEnv } from '../../hooks/useApplicationEnv';
import { NetworkInfoCard } from '../../components/applications/NetworkInfoCard';
import { SecretGeneratorCard } from '../../components/applications/SecretGeneratorCard';

function ApplicationEnvPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState([]); // Alterado para array

  const {
    loading,
    error,
    success,
    appData,
    setAppData,
    handleSaveAll,
    networkInfo,
    generateSecret,
    saveLoading,
    setError,
    setSuccess
  } = useApplicationEnv(id);

  const handleAccordionChange = (subSystemId) => (event, isExpanded) => {
    setExpanded(prev => 
      isExpanded 
        ? [...prev, subSystemId] // Adiciona ao array
        : prev.filter(id => id !== subSystemId) // Remove do array
    );
  };

  const handleToggleExpandAll = () => {
    if (appData && expanded.length === appData.length) {
      // Se todos estão expandidos, recolhe todos
      setExpanded([]);
    } else if (appData) {
      // Se alguns ou nenhum estão expandidos, expande todos
      setExpanded(appData.map(sub => sub._id));
    }
  };

  const handleEnvChange = (subSystemId, varIndex, field, value) => {
    setAppData(prevData => {
      const newData = [...prevData];
      const subSysIndex = newData.findIndex(s => s._id === subSystemId);
      if (subSysIndex === -1) return prevData;

      const newEnvVars = [...newData[subSysIndex].envVars];
      newEnvVars[varIndex] = { ...newEnvVars[varIndex], [field]: value };
      newData[subSysIndex] = { ...newData[subSysIndex], envVars: newEnvVars };
      
      return newData;
    });
  };
  
  const handleAddEnvVar = (subSystemId) => {
    setAppData(prevData => {
      const newData = [...prevData];
      const subSysIndex = newData.findIndex(s => s._id === subSystemId);
      if (subSysIndex === -1) return prevData;

      const newEnvVars = [...newData[subSysIndex].envVars, { _id: `new-${Date.now()}`, key: '', value: '', is_from_example: false }];
      newData[subSysIndex] = { ...newData[subSysIndex], envVars: newEnvVars };
      
      return newData;
    });
  };

  const handleRemoveEnvVar = (subSystemId, varIndex) => {
    setAppData(prevData => {
      const newData = [...prevData];
      const subSysIndex = newData.findIndex(s => s._id === subSystemId);
      if (subSysIndex === -1) return prevData;

      const newEnvVars = newData[subSysIndex].envVars.filter((_, i) => i !== varIndex);
      newData[subSysIndex] = { ...newData[subSysIndex], envVars: newEnvVars };
      
      return newData;
    });
  };

  const onSave = async () => {
    const payload = appData.map(sub => ({
      subSystemId: sub._id,
      envVars: sub.envVars.map(v => ({ 
        key: v.key, 
        value: v.value, 
        is_from_example: v.is_from_example 
      }))
    }));
    await handleSaveAll(payload);
  };
  
  if (loading && !appData) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  if (error && !appData) {
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  const areAllExpanded = appData && appData.length > 0 && expanded.length === appData.length;
  
  return (
    <Box>
      <Button
        startIcon={<FiArrowLeft />}
        onClick={() => navigate(`/applications/${id}`)}
        sx={{ mb: 2 }}
      >
        Voltar para Aplicação
      </Button>
      
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Gerenciamento Centralizado de Env
      </Typography>
      
      {success && <Alert severity="success" sx={{ my: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ my: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* Coluna Principal (Env Vars) */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, mb: 3 }} variant="outlined">
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              justifyContent="space-between" 
              alignItems="center"
              flexWrap="wrap" 
              gap={2}
            >
              <Typography variant="h6" fontWeight={600}>
                Variáveis dos Sub-sistemas
              </Typography>
              <Stack direction="row" spacing={2}>
                <Button
                  variant="outlined"
                  startIcon={areAllExpanded ? <FiChevronsUp /> : <FiChevronsDown />}
                  onClick={handleToggleExpandAll}
                  disabled={!appData || appData.length === 0}
                >
                  {areAllExpanded ? 'Recolher Todos' : 'Expandir Todos'}
                </Button>
                <Button
                  variant="contained"
                  startIcon={saveLoading ? <CircularProgress size={20} color="inherit" /> : <FiSave />}
                  disabled={saveLoading}
                  onClick={onSave}
                >
                  Salvar Todas
                </Button>
              </Stack>
            </Stack>
          </Paper>

          {appData && appData.length > 0 ? appData.map(sub => (
            <Accordion 
              key={sub._id}
              expanded={expanded.includes(sub._id)} // Alterado para includes
              onChange={handleAccordionChange(sub._id)}
              sx={{ '&:before': { display: 'none' }, mb: 1.5 }}
              elevation={0}
              variant="outlined"
            >
              <AccordionSummary
                expandIcon={<FiChevronDown />} // Adicionado ícone
                aria-controls={`panel-${sub._id}-content`}
                id={`panel-${sub._id}-header`}
                sx={{ 
                  borderRadius: 2,
                  '.MuiAccordionSummary-content': { 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    mr: 1 
                  }
                }}
              >
                <Typography variant="h6" fontWeight={500}>{sub.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {sub.envVars.length} variáveis
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                <Stack spacing={2}>
                  {sub.envVars.map((env, index) => (
                    <Stack direction="row" spacing={2} key={env._id || index}>
                      <TextField
                        label="Chave (Key)"
                        value={env.key}
                        onChange={(e) => handleEnvChange(sub._id, index, 'key', e.target.value)}
                        sx={{ flex: 1 }}
                        InputProps={{
                          readOnly: env.is_from_example || env.key === 'PORT',
                        }}
                        variant="filled"
                        helperText={env.key === 'PORT' ? "Gerenciado automaticamente pela Porta" : (env.is_from_example ? "Do .env.example" : "")}
                      />
                      <TextField
                        label="Valor (Value)"
                        value={env.key === 'PORT' ? sub.assigned_port : env.value}
                        onChange={(e) => handleEnvChange(sub._id, index, 'value', e.target.value)}
                        sx={{ flex: 2 }}
                        variant="filled"
                        InputProps={{
                          readOnly: env.key === 'PORT',
                        }}
                        multiline
                      />
                      <Tooltip title="Remover Variável">
                        <span>
                          <IconButton onClick={() => handleRemoveEnvVar(sub._id, index)} sx={{ mt: 1 }} disabled={env.key === 'PORT'}>
                            <FiTrash />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Stack>
                  ))}
                </Stack>
                <Button
                  startIcon={<FiPlus />}
                  onClick={() => handleAddEnvVar(sub._id)}
                  sx={{ mt: 2 }}
                >
                  Adicionar Variável
                </Button>
              </AccordionDetails>
            </Accordion>
          )) : (
            <Paper sx={{ p: 4, borderRadius: 3, textAlign: 'center' }} variant="outlined">
              <Typography color="text.secondary">
                Nenhum sub-sistema encontrado para esta aplicação.
              </Typography>
            </Paper>
          )}
        </Grid>

        {/* Coluna Lateral (Utilidades) */}
        <Grid item xs={12} md={4}>
          <Stack spacing={3}>
            <NetworkInfoCard networkInfo={networkInfo} />
            <SecretGeneratorCard generateSecret={generateSecret} />
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

export default ApplicationEnvPage;