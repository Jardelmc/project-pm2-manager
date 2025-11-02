import { useState, useEffect } from 'react';
import { Box, Typography, Button, CircularProgress, Alert, Paper } from '@mui/material';
import CustomInput from '../../components/forms/CustomInput';
import api from '../../utils/api';
import { StartupSettings } from '../../components/settings/StartupSettings'; // Import new component

function SettingsPage() {
  const [path, setPath] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get('/settings/workspace');
        if (data.success && data.data) {
          setPath(data.data.value);
        }
      } catch (err) {
        setError(err.response?.data?.error || err.message || 'Falha ao buscar configurações.');
 
      } finally {
        setLoading(false);
      }
    };
    
    fetchSettings();
  }, []);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { data } = await api.post('/settings/workspace', { path });
      if (data.success) {
        setSuccess('Diretório salvo com sucesso!');
        setPath(data.data.value);
      } else {
        throw new Error(data.error || 'Failed to save');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Falha ao salvar configuração.');
    } finally {
      setSaveLoading(false);
    }
  };
  
  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>Configurações</Typography>
      
      {/* --- Main Error/Success --- */}
      {error && <Alert severity="error" sx={{ my: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ my: 2 }} onClose={() => setSuccess(null)}>{success}</Alert>}
      
      {/* --- Workspace Settings --- */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 4 }} variant="outlined">
        <Typography variant="h6" fontWeight={600} gutterBottom>
          Diretório de Trabalho
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          {loading && <CircularProgress sx={{ mt: 2 }} />}
          {!loading && (
            <>
              <CustomInput
                label="Diretório de Trabalho (Workspace)"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                helperText="Caminho absoluto no servidor onde as aplicações serão clonadas (ex: /opt/pm2-workspace)"
                fullWidth
                sx={{ mt: 2 }}
                disabled={saveLoading}
              />
              <Button 
                type="submit" 
                variant="contained" 
                sx={{ mt: 3 }} 
                size="large"
                disabled={saveLoading}
              >
                {saveLoading ? <CircularProgress size={26} color="inherit" /> : 'Salvar Diretório'}
              </Button>
            </>
          )}
        </Box>
      </Paper>
      
      {/* --- NEW PM2 Startup Settings --- */}
      <StartupSettings 
        setGlobalSuccess={setSuccess}
        setGlobalError={setError}
      />
    </Box>
  );
}
export default SettingsPage;