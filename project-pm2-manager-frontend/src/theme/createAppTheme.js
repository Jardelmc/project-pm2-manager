import { createTheme } from '@mui/material/styles'
import { colorPalette, shadows, typography, transitions } from './foundations'
import { componentOverrides } from './components'

export const createAppTheme = (mode = 'light') => {
  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: colorPalette.blue[600],
         light: colorPalette.blue[400],
        dark: colorPalette.blue[800],
        contrastText: '#fff'
      },
      secondary: {
        main: colorPalette.purple[600],
        light: colorPalette.purple[400],
        dark: colorPalette.purple[800],
        contrastText: '#fff'
      },
      warning: {
        main: colorPalette.yellow[700],
         light: colorPalette.yellow[500],
        dark: colorPalette.yellow[900],
        contrastText: '#000'
      },
      error: {
        main: colorPalette.red[600],
        light: colorPalette.red[400],
        dark: colorPalette.red[800],
        contrastText: '#fff'
      },
      success: {
        main: colorPalette.green[600],
         light: colorPalette.green[400],
        dark: colorPalette.green[800],
        contrastText: '#fff'
      },
      background: {
        default: mode === 'dark' ? '#0A0A0A' : '#F8F9FA',
        paper: mode === 'dark' ? '#1A1A1A' : '#FFFFFF'
      },
      ...colorPalette
    },
    shadows,
    typography,
    transitions,
    shape: {
      borderRadius: 8
    }
  })

  theme.components = componentOverrides(mode)

  return theme
}