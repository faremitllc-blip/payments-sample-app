/** A small message that fades after a moment ("Copied", "Saved"). One at a time. */
export function useToast() {
  const toast = useState('mo-toast', () => ({ id: 0, text: '', bad: false }))
  let timer: ReturnType<typeof setTimeout> | undefined
  function say(text: string, bad = false) {
    toast.value = { id: toast.value.id + 1, text, bad }
    if (import.meta.client) {
      clearTimeout(timer)
      timer = setTimeout(() => (toast.value = { ...toast.value, text: '' }), 2600)
    }
  }
  return { toast, say }
}
