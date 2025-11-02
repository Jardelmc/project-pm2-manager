import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Typography, CircularProgress, Alert, Tabs, Tab,
  Chip, Stack
} from '@mui/material';
import { FiHardDrive } from 'react-icons/fi';
import api from '../../utils/api';
import TabPanel from '../../components/utils/TabPanel';
import { SubSystemOverviewTab } from '../../components/subsystems/SubSystemOverviewTab';
import { SubSystemDeployTab } from '../../components/subsystems/SubSystemDeployTab';
import { SubSystemEnvTab } from '../../components/subsystems/SubSystemEnvTab';
import { SubSystemLogsTab } from '../../components/subsystems/SubSystemLogsTab';
import { SubSystemScriptsTab } from '../../components/subsystems/SubSystemScriptsTab'; // Import new tab

function SubSystemDetailPage() {
  const { id } = useParams();
  const [tabValue, setTabValue] = useState(0);
  const [subSystem, setSubSystem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Page-level error

  // == Main Fetch (SubSystem Details) ==
  const fetchSubSystem = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/subsystems/${id}`);
      if (data.success) {
        setSubSystem(data.data);
      } else {
        throw new Error(data.error || 'Sub-sistema não encontrado.');
      }
    } catch (err) {
      
  
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchSubSystem();
  }, [fetchSubSystem]);

  // == Tab Change Handler ==
  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  // == Main Render ==
  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;
  }

  if (error && !subSystem) {
    // This is a critical error (page load failed)
    return <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>;
  }

  if (!subSystem) {
    return <Typography>Subsistema não encontrado.</Typography>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            {subSystem.name}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            
        
            <FiHardDrive size={14} /> {subSystem.workspace_path}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Chip
              label={`Tipo: ${subSystem.sub_system_type}`}
              color={subSystem.sub_system_type === 'BACKEND' ? 'primary' : 'secondary'}
              size="small"
  
           />
  
             <Chip
              label={`Porta: ${subSystem.assigned_port}`}
              color="default"
              size="small"
            />
          </Stack>
        </Box>
  
     </Box>

      {/* Non-critical page error (e.g. 
      if we had a "delete" button here) */}
      {error && <Alert severity="error" sx={{ my: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="subsystem detail tabs">
          <Tab label="Overview" id="subsystem-tab-0" />
          <Tab label="Deploy" id="subsystem-tab-1" />
     
           <Tab label="Environment" id="subsystem-tab-2" />
          <Tab label="Logs" id="subsystem-tab-3" />
          <Tab label="Scripts" id="subsystem-tab-4" /> {/* Add new tab */}
        </Tabs>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <SubSystemOverviewTab 
          subSystem={subSystem} 
          tabValue={tabValue} 
        />
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
    
         <SubSystemDeployTab 
          subSystem={subSystem} 
           tabValue={tabValue} 
        />
      </TabPanel>

      <TabPanel value={tabValue} index={2}>
        <SubSystemEnvTab 
          subSystem={subSystem} 
          tabValue={tabValue} 
        />
      </TabPanel>

     
       <TabPanel value={tabValue} index={3}>
        <SubSystemLogsTab 
           subSystemId={subSystem._id} 
           pm2_name={subSystem.pm2_name}
           tabValue={tabValue} 
        />
      </TabPanel>
      
      {/* Add new tab panel */}
      <TabPanel value={tabValue} index={4}>
        <SubSystemScriptsTab 
           subSystem={subSystem} 
           tabValue={tabValue} 
        />
      </TabPanel>
    </Box>
  );
}

export default SubSystemDetailPage;