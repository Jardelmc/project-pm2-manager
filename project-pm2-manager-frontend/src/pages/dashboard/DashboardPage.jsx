import { useState } from "react";
import { Box, Typography, Paper, Alert, Grid, Stack, Button, CircularProgress } from "@mui/material";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import { useDashboard } from "../../hooks/useDashboard";
import { StatusChip } from "../../components/subsystems/StatusChip";
import { formatBytes } from "../../utils/formatBytes";
import { useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiCpu,
  FiHardDrive,
  FiPlayCircle,
  FiStopCircle,
  FiAlertCircle,
  FiRefreshCw, // Import refresh icon
} from "react-icons/fi";
import api from "../../utils/api"; // Import api

// Helper to format uptime (from ms)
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

// FIX: The signature for valueGetter is (value, row), not (params).
// The params object is for renderCell.
const columns = [
  {
    field: "status",
    headerName: "Status",
    width: 120,
    valueGetter: (value, row) => row?.pm2?.status,
    renderCell: (params) => <StatusChip status={params.row?.pm2?.status} />,
  },
  {
    field: "applicationName",
    headerName: "Aplicação",
    flex: 1,
    minWidth: 150,
  },
  {
    field: "name",
    headerName: "Sub-sistema",
    flex: 1.5,
    minWidth: 200,
  },
  {
    
    field: "req_per_min",
    headerName: "R/min",
    width: 100,
    valueGetter: (value, row) => row?.pm2?.req_per_min,
    renderCell: (params) => params.row?.pm2?.req_per_min ||
 "0",
  },
  {
    field: "active_requests",
    headerName: "Active Req",
    width: 100,
    valueGetter: (value, row) => row?.pm2?.active_requests,
    renderCell: (params) => params.row?.pm2?.active_requests ||
 0,
  },
  {
    field: "uptime",
    headerName: "Uptime",
    width: 120,
    valueGetter: (value, row) => row?.pm2?.uptime,
    renderCell: (params) => formatUptime(params.row?.pm2?.uptime),
  },
  {
    field: "cpu",
    headerName: "CPU",
    width: 100,
    valueGetter: (value, row) => row?.pm2?.monit?.cpu,
    renderCell: (params) => `${params.row?.pm2?.monit?.cpu ||
 0} %`,
  },
  {
    field: "memory",
    headerName: "Memória",
    width: 120,
    valueGetter: (value, row) => row?.pm2?.monit?.memory,
    renderCell: (params) => formatBytes(params.row?.pm2?.monit?.memory || 0),
  },
  {
    field: "restart_time",
    headerName: "Restarts",
    width: 100,
    valueGetter: (value, row) => row?.pm2?.restart_time,
  },
  {
    field: "assigned_port",
    headerName: "Porta",
    width: 100,
    valueGetter: (value, row) => row?.assigned_port,
  },
];
// Helper component for stat cards
const StatCard = ({ title, value, icon, color }) => {
  return (
    <Grid item xs={12} sm={6} md={4} lg={2}>
      <Paper
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          gap: 2,
          borderRadius: 3,
        
        }}
        variant="outlined"
      >
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            display: "flex",
            
 alignItems: "center",
            justifyContent: "center",
            bgcolor: (theme) =>
              theme.palette.mode === "dark"
                ? theme.palette[color].dark
                : theme.palette[color].light,
            color: (theme) =>
        
       theme.palette.mode === "dark"
                ? theme.palette[color].light
                : theme.palette[color].dark,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box>
 
          <Typography variant="body2" color="text.secondary">
            {title}
          </Typography>
          <Typography variant="h6" fontWeight={600}>
            {value}
          </Typography>
        </Box>
      </Paper>
    </Grid>
  );
};

function DashboardPage() {
  const { systems, stats, loading, error: dashboardError } = useDashboard();
  const navigate = useNavigate();
  const [actionLoading, setActionLoading] = useState(null); // 'start', 'stop', 'restart'
  const [actionError, setActionError] = useState(null);

  const handleControlAll = async (action) => {
    setActionLoading(action);
    setActionError(null);
    try {
      await api.post(`/dashboard/control/${action}-all`);
      // A UI será atualizada automaticamente via WebSocket (useDashboard)
    } catch (err) {
      setActionError(err.response?.data?.error || err.message || `Falha ao ${action}.`);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Status em tempo real de todos os sub-sistemas.
      </Typography>

      {/* Combine dashboardError (hook) and actionError (local) */}
      {(dashboardError || actionError) && (
        <Alert 
          severity="error" 
          sx={{ mb: 2 }} 
          onClose={() => { setActionError(null); /* dashboardError não pode ser limpado aqui */ }}
        >
          {actionError || dashboardError}
        </Alert>
      )}

      {/* Stats Grid */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <StatCard
          title="Rodando"
          value={stats?.running ?? 0}
          icon={<FiPlayCircle size={22} />}
          color="success"
        />
        <StatCard
     
           title="Parados"
          value={stats?.stopped ?? 0}
          icon={<FiStopCircle size={22} />}
          color="grey"
        />
        <StatCard
          title="Com Falha"
          value={stats?.errored ?? 0}
          icon={<FiAlertCircle size={22} />}
          
 color="error"
        />
        <StatCard
          title="Total"
          value={stats?.total ??
 0}
          icon={<FiActivity size={22} />}
          color="primary"
        />
        <StatCard
          title="CPU (Total)"
          value={`${Math.round(stats?.totalCpu ?? 0)} %`}
          icon={<FiCpu size={22} />}
          color="warning"
        />
        
 <StatCard
          title="Memória (Total)"
          value={formatBytes(stats?.totalMemory ?? 0)}
          icon={<FiHardDrive size={22} />}
          color="secondary"
        />
      </Grid>

      {/* Control Buttons */}
      <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
        <Button
          variant="contained"
          color="success"
          startIcon={actionLoading === 'start' ? <CircularProgress size={20} color="inherit" /> : <FiPlayCircle />}
          disabled={!!actionLoading}
          onClick={() => handleControlAll('start')}
        >
          Iniciar Todos
        </Button>
        <Button
          variant="contained"
          color="error"
          startIcon={actionLoading === 'stop' ? <CircularProgress size={20} color="inherit" /> : <FiStopCircle />}
          disabled={!!actionLoading}
          onClick={() => handleControlAll('stop')}
        >
          Parar Todos
        </Button>
        <Button
          variant="outlined"
          color="primary"
          startIcon={actionLoading === 'restart' ? <CircularProgress size={20} color="inherit" /> : <FiRefreshCw />}
          disabled={!!actionLoading}
          onClick={() => handleControlAll('restart')}
        >
          Reiniciar Todos
        </Button>
      </Stack>

      <Paper
        sx={{ height: "65vh", width: "100%", borderRadius: 3 }}
        variant="outlined"
      >
      
   <DataGrid
          rows={systems}
          columns={columns}
          loading={loading}
          getRowId={(row) => row._id}
          onRowClick={(params) => navigate(`/subsystems/${params.id}`)}
          slots={{
            toolbar: GridToolbar,
          }}
          slotProps={{
 
           row: {
              style: { cursor: "pointer" },
            },
            toolbar: {
              showQuickFilter: true,
            },
          }}
        
   initialState={{
            pagination: {
              paginationModel: { pageSize: 25, page: 0 },
            },
            sorting: {
              sortModel: [{ field: "applicationName", sort: "asc" }],
            },
        
   }}
          pageSizeOptions={[10, 25, 50, 100]}
          disableRowSelectionOnClick
        />
      </Paper>
    </Box>
  );
}

export default DashboardPage;