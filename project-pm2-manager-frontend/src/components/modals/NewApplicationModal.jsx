import { useState } from 'react';
import {
  Box, Button, Typography, Modal, CircularProgress, Alert, Stack
} from '@mui/material';
import CustomInput from '../forms/CustomInput';
import api from '../../utils/api';

const modalStyle = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: { xs: '90%', sm: 500 },
  bgcolor: 'background.paper',
  borderRadius: 3,
  boxShadow: 24,
  p: 4,
};

function NewApplicationModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const resetAndClose = () => {
    setName('');
    setDescription('');
    setIsLoading(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const { data } = await api.post('/applications', { name, description });
      if (!data.success) {
        throw new Error(data.error || 'Failed to create application');
      }
      onCreated(data.data); // Pass new app data back
      resetAndClose();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Falha ao criar aplicação.');
      setIsLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={resetAndClose}>
      <Box sx={modalStyle}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Nova Aplicação
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Crie um container lógico para agrupar seus sub-sistemas.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={3}>
            <CustomInput
              label="Nome da Aplicação"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              disabled={isLoading}
            />
            <CustomInput
              label="Descrição (Opcional)"
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isLoading}
              multiline
              rows={3}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={isLoading || !name}
            >
              {isLoading ? <CircularProgress size={26} color="inherit" /> : 'Criar Aplicação'}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Modal>
  );
}

export default NewApplicationModal;