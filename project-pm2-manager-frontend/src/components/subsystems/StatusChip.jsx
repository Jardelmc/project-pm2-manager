import { Chip } from '@mui/material';

const colorMap = {
  // Success (Green)
  'RUNNING': 'success',
  'ONLINE': 'success',
  'SUCCESS': 'success',

  // Error (Red)
  'ERRORED': 'error',
  'FAILED': 'error',

  // Info (Blue) - In-progress states
  'PENDING': 'info',
  'CLONING': 'info',
  'INSTALLING': 'info',
  'BUILDING': 'info',
  'STARTING': 'info',
  'LAUNCHING': 'info',

  // Warning (Orange/Yellow) - Intermediate/Unknown states
  'STOPPING': 'warning',
  'WAITING RESTART': 'warning',
  
  // Default (Grey) - Stopped states
  'STOPPED': 'default',
  'UNKNOWN': 'default',
};
export const StatusChip = ({ status }) => {
  const upperStatus = (status || 'unknown').toUpperCase();
  return <Chip label={upperStatus} color={colorMap[upperStatus] || 'default'} size="small" sx={{ fontWeight: 600 }} />;
};