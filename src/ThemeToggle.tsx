import { useEffect, useState } from 'react'
import { Icon } from './Icon'

// The saved choice wins; a first visit follows the device setting.
function initialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* storage blocked */ }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(initialTheme)
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <div className="topbar">
      <a className="link" href="#guide">How it works</a>
      <button className="link" onClick={() => {
        setTheme(next)
        try { localStorage.setItem('theme', next) } catch { /* storage blocked */ }
      }}>
        <Icon name={next === 'light' ? 'lamp' : 'crescent'} />{next === 'light' ? 'Light mode' : 'Dark mode'}
      </button>
    </div>
  )
}
