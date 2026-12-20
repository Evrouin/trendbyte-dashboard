/**
 * Last line of defence: unhandled client errors become a toast
 * instead of failing silently.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { error } = useToast()
  let last = 0

  const notify = () => {
    if (Date.now() - last < 5000) return
    last = Date.now()
    error('Something went wrong. Please try again.')
  }

  nuxtApp.hook('vue:error', notify)
  window.addEventListener('unhandledrejection', notify)
})
