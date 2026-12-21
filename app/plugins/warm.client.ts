/**
 * The free-tier API sleeps when idle. Ping it as soon as the app loads so it is
 * already waking up by the time the user navigates. Failures are ignored.
 */
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const { hooks } = useApiSlow()

  const ping = () =>
    apiRequest(`${config.public.apiUrl}/api/status`, { retries: 0, ...hooks }).catch(() => {})

  useNuxtApp().hook('app:mounted', () => {
    void ping()
  })
})
