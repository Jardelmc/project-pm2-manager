import { useState } from 'react';
import {
  Paper, Typography, List, ListItem, ListItemText, IconButton, Tooltip,
  Box, Snackbar, Alert, Stack
} from '@mui/material';
import { FiCopy, FiServer } from 'react-icons/fi';

export const NetworkInfoCard = ({ networkInfo }) => {
  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopy = (address) => {
    navigator.clipboard.writeText(address);
    setCopySuccess(true);
  };

  const handleCloseSnackbar = () => {
    setCopySuccess(false);
  };

  return (
    <Paper sx={{ p: 2, borderRadius: 3 }} variant="outlined">
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <FiServer size={20} />
        <Typography variant="h6" fontWeight={600}>
          IPs do Servidor
        </Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        IPs locais (não-internos) detectados no servidor backend.
      </Typography>
      <Box sx={{ maxHeight: 250, overflowY: 'auto' }}>
        <List dense>
          {networkInfo && networkInfo.length > 0 ? networkInfo.map((iface, index) => (
            <ListItem
              key={index}
              disableGutters
              secondaryAction={
                <Tooltip title="Copiar IP">
                  <IconButton edge="end" aria-label="copy" onClick={() => handleCopy(iface.address)}>
                    <FiCopy size={16} />
                  </IconButton>
                </Tooltip>
              }
            >
              <ListItemText
                primary={iface.address}
                secondary={`${iface.name} (${iface.family})`}
              />
            </ListItem>
          )) : (
            <ListItem>
              <ListItemText primary="Nenhum IP local encontrado." />
            </ListItem>
          )}
        </List>
      </Box>

      <Snackbar
        open={copySuccess}
        autoHideDuration={2000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity="success" sx={{ width: '100%' }}>
          IP copiado para a área de transferência!
        </Alert>
      </Snackbar>
    </Paper>
  );
};