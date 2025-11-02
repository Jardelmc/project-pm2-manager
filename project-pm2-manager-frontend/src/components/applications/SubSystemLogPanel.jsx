import { useState, useRef, useEffect } from 'react';
import {
  Box, Typography, Paper, Stack, Button, ToggleButton, ToggleButtonGroup,
  Tooltip, CircularProgress,
  FormControlLabel, Checkbox
} from '@mui/material';
import { FiDownload } from 'react-icons/fi';
import { useRealtimeLogStream } from '../../hooks/useRealtimeLogStream';
import api from '../../utils/api';
import Convert from 'ansi-to-html';
const ansiConverter = new Convert({ newline: true });

export const SubSystemLogPanel = ({ subSystem }) => {
  const { logs, loading, error } = useRealtimeLogStream(subSystem._id, subSystem.pm2_name);
  const [logFilter, setLogFilter] = useState('all'); // 'all', 'out', 'err'
  const [downloadLoading, setDownloadLoading] = useState(false);
  const logContainerRef = useRef(null);
  const logEndRef = useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);

  const handleFilterChange = (event, newFilter) => {
    if (newFilter !== null) {
      setLogFilter(newFilter);
    }
  };

  const handleDownload = async () => {
    setDownloadLoading(true);
    try {
      const response = await api.get(`/subsystems/${subSystem._id}/logs/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${subSystem.pm2_name}-logs.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

    } catch (err) {
      console.error("Falha ao baixar logs", err);
      alert('Falha ao baixar os logs.');
    } finally {
      setDownloadLoading(false);
    }
  };

  // Smart auto-scrolling
  useEffect(() => {
    // MODIFIED: Only scroll if autoScroll is enabled AND user is at the bottom
    if (isAtBottom && logContainerRef.current && autoScroll) { // Check logContainerRef
      // Defer scroll to next tick to ensure DOM is updated
      setTimeout(() => {
        if (logContainerRef.current) {
          // FIX: Scroll o *container* para o fundo, em vez de scrollar o elemento para a vista global
          logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
      }, 0);
     
    }
  }, [logs, isAtBottom, autoScroll]); // <-- Add autoScroll dependency

  // Track if user is at the bottom
  const handleScroll = () => {
    if (logContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = logContainerRef.current;
      // Check if user is within 50px of the bottom
      const atBottom = scrollHeight - scrollTop - clientHeight < 50;
      setIsAtBottom(atBottom);
    }
  };

  return (
    <Paper sx={{ 
      p: 2, 
      borderRadius: 3, 
      display: 'flex', 
      flexDirection: 'column', 
      maxHeight: '75vh'
    }} 
      variant="outlined"
    >
      <Stack 
        direction="row" 
        justifyContent="space-between" 
        alignItems="center" 
        sx={{ mb: 2, flexShrink: 0, flexWrap: 'wrap', gap: 1 }}
      >
        <Typography variant="h6" fontWeight={600}>{subSystem.name}</Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
 
          
          {/* <-- NEW: Auto-scroll Checkbox --> */}
          <FormControlLabel
            control={
              <Checkbox
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
     
                size="small"
              />
            }
            label="Auto-Scroll"
            sx={{ mr: 1, '& .MuiTypography-root': { fontSize: '0.875rem' } }}
          />
          {/* <-- END: Auto-scroll Checkbox --> */}

    
          <ToggleButtonGroup
            value={logFilter}
            exclusive
            onChange={handleFilterChange}
            size="small"
          >
            <ToggleButton value="all" sx={{ textTransform: 'none', fontWeight: 500 }}>Ambos</ToggleButton>
            <ToggleButton value="out" sx={{ textTransform: 'none', 
fontWeight: 500 }}>Out</ToggleButton>
            <ToggleButton value="err" sx={{ textTransform: 'none', fontWeight: 500 }}>Err</ToggleButton>
          </ToggleButtonGroup>
          
          <Tooltip title="Download Logs (.zip)">
            <Button
              variant="outlined"
              onClick={handleDownload}
      
              disabled={downloadLoading}
              sx={{ minWidth: 'auto', p: '5px 10px' }}
            >
              {downloadLoading ?
<CircularProgress size={20} color="inherit" /> : <FiDownload />}
            </Button>
          </Tooltip>
        </Stack>
      </Stack>
      
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexGrow: 1, minHeight: 300 }}>
          <CircularProgress />
        </Box>
     
      )}

      {!loading && (
        <Paper 
          ref={logContainerRef} // Ref for the scrolling container
          onScroll={handleScroll} // Attach scroll handler
          sx={{ 
            p: 2, 
            bgcolor: 'background.default', 
            flexGrow: 
1, 
            overflowY: 'auto', 
            minHeight: 300, 
          }} 
          variant="outlined"
        >
          <Box 
          
            component="pre" 
            sx={{ 
              margin: 0, 
              whiteSpace: 'pre-wrap', 
              wordBreak: 'break-all', 
              fontSize: '0.8rem', 
              fontFamily: 'monospace',
     
              bgcolor: (theme) => theme.palette.mode === 'dark' ?
'#000' : '#FFF',
              color: (theme) => theme.palette.mode === 'dark' ?
'#FFF' : '#000',
              borderRadius: 1,
              p: 1.5
            }}
          >
            {error && <Typography color="error">{`Erro: ${error}`}</Typography>}
            
            {(logFilter === 'all' || logFilter === 
'out') && (
              <Box 
                dangerouslySetInnerHTML={{ 
                  __html: ansiConverter.toHtml(logs.out_log || (logFilter === 'out' ? 'Nenhum log de output.' : '')) 
                }} 
              />
    
            )}
            
            {(logFilter === 'all' && logs.out_log && logs.err_log) && <hr style={{borderColor: 'divider', margin: '8px 0'}}/>}
            
            {(logFilter === 'all' || logFilter === 'err') && (
              <Box 
        
                dangerouslySetInnerHTML={{ 
                  __html: ansiConverter.toHtml(logs.err_log || (logFilter === 'err' ? 'Nenhum log de erro.' : '')) 
                }} 
              />
            )}
            
     
            {/* This div is the target to scroll to */}
            <div ref={logEndRef} />
          </Box>
        </Paper>
      )}
    </Paper>
  );
};