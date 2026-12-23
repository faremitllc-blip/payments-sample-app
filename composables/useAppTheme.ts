/** Dark or light for the signed-in app. Dark is the default. The choice is kept on this device. */
export function useAppTheme() {
  const mode = useState<'dark' | 'light'>('mo-app-theme', () => 'dark')
  const themeName = computed(() => (mode.value === 'light' ? 'glassLight' : 'glass'))

  function load() {
    try {
      const saved = localStorage.getItem('mo.appTheme')
      if (saved === 'light' || saved === 'dark') mode.value = saved
    } catch { /* private mode: stay on dark */ }
    apply()
  }
  function apply() {
    if (import.meta.client) document.documentElement.style.colorScheme = mode.value
  }
  function toggle() {
    mode.value = mode.value === 'light' ? 'dark' : 'light'
    try { localStorage.setItem('mo.appTheme', mode.value) } catch { /* ignore */ }
    apply()
  }
  return { mode, themeName, load, toggle }
}
