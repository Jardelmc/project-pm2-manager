import { Outlet, useLocation } from 'react-router-dom'
import { Box, AppBar, Toolbar, Container } from '@mui/material'
import MainNav from '../navigation/MainNav'

function DashboardLayout() {
  const location = useLocation();
  // Detect if we are on the log viewer page to use full width
  const isLogViewerPage = location.pathname.includes('/applications/') && location.pathname.endsWith('/logs');
  // Detect if we are on the dashboard page
  const isDashboardPage = location.pathname === '/' || location.pathname === '/dashboard';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
       <AppBar
         position="sticky"
        sx={{
          bgcolor: 'background.paper',
          color: 'text.primary',
          boxShadow: 'none',
          borderBottom: 1,
          borderColor: 'divider',
        
        }}
      >
        {/* Use a full-width container for the nav bar itself */}
        <Container maxWidth={false}>
            <Toolbar disableGutters>
            <MainNav />
          </Toolbar>
        </Container>
      </AppBar>

      <Box
        component="main"
   
         sx={{
          flexGrow: 1,
          py: 4,
        }}
      >
         {/* Use full-width (maxWidth={false}) on the log viewer OR dashboard, 
           otherwise keep the standard 'lg' width.
         */}
         <Container maxWidth={isLogViewerPage || isDashboardPage ? false : 'lg'}>
  
            <Outlet />
        </Container>
      </Box>
    </Box>
  )
}

export default DashboardLayout