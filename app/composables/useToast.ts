export type ToastVariant = 'info' | 'error'

export const useToast = () => {
  const message = useState<string | null>('toast-message', () => null)
  const variant = useState<ToastVariant>('toast-variant', () => 'info')
  let timer: ReturnType<typeof setTimeout> | undefined

  const show = (msg: string, duration = 3000, type: ToastVariant = 'info') => {
    clearTimeout(timer)
    message.value = msg
    variant.value = type
    timer = setTimeout(() => {
      message.value = null
    }, duration)
  }

  const error = (msg: string, duration = 5000) => show(msg, duration, 'error')

  return { message, variant, show, error }
}
