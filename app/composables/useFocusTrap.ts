const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Keeps keyboard focus inside `container` while `active` is true, closes on Escape,
 * and returns focus to the previously focused element when it deactivates.
 */
export const useFocusTrap = (
  container: Ref<HTMLElement | null>,
  active: Ref<boolean>,
  onEscape: () => void,
) => {
  let previous: HTMLElement | null = null

  const focusables = () =>
    Array.from(container.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
      (el) => !el.hasAttribute('disabled'),
    )

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onEscape()
      return
    }
    if (e.key !== 'Tab') return
    const items = focusables()
    if (!items.length) {
      e.preventDefault()
      return
    }
    const first = items[0]!
    const last = items[items.length - 1]!
    const current = document.activeElement
    if (e.shiftKey && (current === first || !container.value?.contains(current))) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && (current === last || !container.value?.contains(current))) {
      e.preventDefault()
      first.focus()
    }
  }

  watch(
    active,
    async (isActive) => {
      if (isActive) {
        previous = document.activeElement as HTMLElement | null
        document.addEventListener('keydown', onKeydown)
        await nextTick()
        const items = focusables()
        ;(items[0] ?? container.value)?.focus()
      } else {
        document.removeEventListener('keydown', onKeydown)
        previous?.focus?.()
        previous = null
      }
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
}
