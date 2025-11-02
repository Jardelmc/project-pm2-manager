import { useLocation, useNavigate } from "react-router-dom";
import { Box, Button, Typography, IconButton, Tooltip } from "@mui/material";
import { FiGrid, FiSettings, FiLogOut, FiSun, FiMoon, FiArchive, FiActivity } from "react-icons/fi"; // Import FiActivity
import { useTheme } from "../../hooks/useTheme";
import { useAuth } from "../../contexts/AuthContext";

const menuItems = [
  { path: "/dashboard", label: "Dashboard", icon: <FiActivity /> }, // Add new
  { path: "/applications", label: "Aplicações", icon: <FiGrid /> }, // Updated path
  { path: "/log-rotate", label: "Log Rotate", icon: <FiArchive /> },
  { path: "/settings", label: "Configurações", icon: <FiSettings /> },
];

function MainNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/auth/signin');
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
      <Typography variant="h6" fontWeight={700} sx={{ mr: 4 }}>
        PM2 Manager
      </Typography>
      
      <Box sx={{ flexGrow: 1 }}>
        {menuItems.map((item) => {
          // Handle active state
          // Dashboard is active for '/' or '/dashboard'
          // Others are active if the path starts with their path
          const isActive = (item.path === '/dashboard')
            ? (location.pathname === '/' || location.pathname === '/dashboard')
            : location.pathname.startsWith(item.path);

          return (
            <Button
              key={item.path}
              onClick={() => navigate(item.path)}
              variant={isActive ? "contained" : "text"}
              disableElevation
              startIcon={item.icon}
              sx={{ 
                mr: 1, 
                color: isActive ? 'primary.contrastText' : 'text.secondary',
              }}
            >
              {item.label}
            </Button>
          );
        })}
      </Box>

      <Typography variant="body2" sx={{ mr: 2 }}>
        Olá, <strong>{user?.username}</strong>
      </Typography>

      <Tooltip title={mode === 'dark' ? 'Modo Claro' : 'Modo Escuro'}>
        <IconButton onClick={toggleTheme} sx={{ mr: 1 }}>
          {mode === 'dark' ? <FiSun /> : <FiMoon />}
        </IconButton>
      </Tooltip>
      
      <Tooltip title="Sair">
        <IconButton onClick={handleLogout} color="error">
          <FiLogOut />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

export default MainNav;