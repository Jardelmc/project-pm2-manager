export const componentOverrides = (mode) => ({
  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: 8,
        textTransform: 'none',
        fontWeight: 500,
        transition: 'all 0.15s ease-in-out',
        '&:hover': {
          transform: 'translateY(-1px)'
        }
      },
      
       contained: {
        boxShadow: 'none',
        '&:hover': {
          boxShadow: '0px 4px 8px rgba(0,0,0,0.12)'
        }
      }
    }
  },
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: 12,
        boxShadow: mode === 'dark' 
           ? '0px 2px 4px rgba(0,0,0,0.2)' 
          : '0px 2px 4px rgba(0,0,0,0.06)'
      }
    }
  },
  MuiPaper: {
    styleOverrides: {
      root: {
        backgroundImage: 'none'
      },
      rounded: {
        borderRadius: 12
      }
    }
  },
  MuiFilledInput: {
    styleOverrides: {
      
       root: {
        borderRadius: 8,
        backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
        '&:hover': {
          backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'
        },
        '&.Mui-focused': {
          backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'
        }
      }
    }
  },
  MuiChip: {
    styleOverrides: {
      root: {
        borderRadius: 8
      }
    }
  },
  MuiAlert: {
    styleOverrides: {
      root: {
        borderRadius: 8
      }
    }
  },
  MuiDataGrid: {
     styleOverrides: {
      root: {
        border: 'none',
        borderRadius: 12
      }
    }
  }
})