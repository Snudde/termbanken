import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'
const KEY = 'tb-theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')

const initial = (): Theme => {
  const set = document.documentElement.dataset.theme
  if (set === 'light' || set === 'dark') return set
  return media.matches ? 'dark' : 'light'
}

/** Ljust/mörkt läge. Följer systemet tills man väljer själv, sedan sparas valet. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial)

  useEffect(() => {
    const follow = () => {
      if (!localStorage.getItem(KEY)) setTheme(media.matches ? 'dark' : 'light')
    }
    media.addEventListener('change', follow)
    return () => media.removeEventListener('change', follow)
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* lagring blockerad: valet gäller tills sidan laddas om */
    }
    setTheme(next)
  }

  return { theme, toggle }
}
