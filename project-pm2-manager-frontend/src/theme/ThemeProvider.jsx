import { createContext, useState, useMemo, useEffect } from 'react'
import { ThemeProvider as MuiThemeProvider, CssBaseline } from '@mui/material'
import { createAppTheme } from './createAppTheme'

export const ThemeContext = createContext({
  mode: 'light',
  toggleTheme: () => {}
})

export const ThemeProvider = ({ children }) => {
  const [mode, setMode] = useState(() => {
    const savedMode = localStorage.getItem('theme-mode')
    if (savedMode) return savedMode
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  useEffect(() => {
    localStorage.setItem('theme-mode', mode)
  }, [mode])

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'))
  }

  const theme = useMemo(() => createAppTheme(mode), [mode])

  const contextValue = useMemo(() => ({
    mode,
    toggleTheme
  }), [mode])

  return (
    <ThemeContext.Provider value={contextValue}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
       </MuiThemeProvider>
    </ThemeContext.Provider>
  )
}