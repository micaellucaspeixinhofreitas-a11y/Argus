import { useState } from 'react'
export const ThemeProvider = ({ children }) => children
export function useTheme() {
  const [theme, set] = useState(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  const setTheme = t => { document.documentElement.classList.toggle('dark', t === 'dark'); set(t) }
  return { theme, resolvedTheme: theme, systemTheme: theme, setTheme, themes: ['light', 'dark'] }
}
