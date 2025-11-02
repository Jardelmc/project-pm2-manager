import { Outlet } from 'react-router-dom'
import { Box, Paper, Container } from '@mui/material'

function AuthLayout() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={3}
          sx={{
            p: 4,
            borderRadius: 3
          }}
        >
          <Outlet />
        </Paper>
      </Container>
    </Box>
  )
}

export default AuthLayout