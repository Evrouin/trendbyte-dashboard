/** All tracked technology names, used for search suggestions. Failures are silent. */
export const useTechNames = () => {
  const { data, loading, error, retry } = useApiRequest<{ names: string[] }>(
    'tech-names',
    '/api/trends/names',
  )
  const names = computed(() => data.value?.names ?? [])
  return { names, loading, error, retry }
}
