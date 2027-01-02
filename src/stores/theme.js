import { ref } from 'vue'

const STORAGE_KEY = 'gautech_panel_theme'

function initialDark() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'dark'
  } catch {
    return false
  }
}

const isDark = ref(initialDark())

function applyTheme(dark) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light')
  } catch {
    // storage devre dışıysa yoksay
  }
}

applyTheme(isDark.value)

export function useTheme() {
  function toggleTheme() {
    isDark.value = !isDark.value
    applyTheme(isDark.value)
  }

  function setDark(val) {
    isDark.value = Boolean(val)
    applyTheme(isDark.value)
  }

  return {
    isDark,
    toggleTheme,
    setDark
  }
}
