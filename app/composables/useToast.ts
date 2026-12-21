export type ToastVariant = 'info' | 'error'

export interface ToastAction {
  label: string
  handler: () => void
}

// One timer for the whole app, so a new toast always resets the previous one.
let timer: ReturnType<typeof setTimeout> | undefined

export const useToast = () => {
  const message = useState<string | null>('toast-message', () => null)
  const variant = useState<ToastVariant>('toast-variant', () => 'info')
  const action = useState<ToastAction | null>('toast-action', () => null)

  const show = (
    msg: string,
    duration = 3000,
    type: ToastVariant = 'info',
    toastAction: ToastAction | null = null,
  ) => {
    clearTimeout(timer)
    message.value = msg
    variant.value = type
    action.value = toastAction
    timer = setTimeout(() => {
      message.value = null
      action.value = null
    }, duration)
  }

  const error = (msg: string, duration = 5000) => show(msg, duration, 'error')

  /** Shows a toast with one action button, for example Undo. Stays a little longer. */
  const showWithAction = (msg: string, toastAction: ToastAction, duration = 6000) =>
    show(msg, duration, 'info', toastAction)

  const dismiss = () => {
    clearTimeout(timer)
    message.value = null
    action.value = null
  }

  return { message, variant, action, show, error, showWithAction, dismiss }
}
