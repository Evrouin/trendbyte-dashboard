import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import {
  primaryLinks,
  toolsItems,
  aboutItems,
  errorPageLinks,
  isActivePath,
} from '../app/utils/navLinks'
import NavMenu from '../app/components/NavMenu.vue'

const NuxtLink = {
  props: ['to'],
  template: '<a :href="to"><slot /></a>',
}

describe('navLinks', () => {
  it('has no duplicate destinations or labels', () => {
    const all = [...primaryLinks, ...toolsItems, ...aboutItems]
    const labels = all.map((l) => l.label)
    expect(new Set(labels).size).toBe(labels.length)
    const to = all.filter((l) => l.to).map((l) => l.to)
    expect(new Set(to).size).toBe(to.length)
  })

  it('marks only export as an action', () => {
    expect(toolsItems.filter((i) => i.action).map((i) => i.label)).toEqual(['Export trends'])
  })

  it('error pages reuse the shared links', () => {
    expect(errorPageLinks.slice(0, primaryLinks.length)).toEqual(primaryLinks)
    expect(errorPageLinks.every((l) => !!l.to)).toBe(true)
  })

  it('matches the current page and its children, and the home page only on /', () => {
    expect(isActivePath('/', '/')).toBe(true)
    expect(isActivePath('/trends/react', '/')).toBe(false)
    expect(isActivePath('/trends/react', '/trends')).toBe(true)
    expect(isActivePath('/trends-old', '/trends')).toBe(false)
    expect(isActivePath('/tools/compare', '/tools')).toBe(true)
  })
})

describe('NavMenu', () => {
  const make = (open = true) =>
    mount(NavMenu, {
      props: {
        label: 'Tools',
        items: toolsItems,
        open,
        active: false,
        currentPath: '/tools/compare',
      },
      global: { stubs: { NuxtLink } },
      attachTo: document.body,
    })

  it('exposes menu roles and marks the current page', () => {
    const w = make()
    expect(w.find('[data-test=menu-trigger]').attributes('aria-haspopup')).toBe('menu')
    expect(w.find('[role=menu]').exists()).toBe(true)
    const items = w.findAll('[role=menuitem]')
    expect(items).toHaveLength(toolsItems.length)
    expect(w.find('[aria-current=page]').text()).toBe('Compare')
    w.unmount()
  })

  it('moves focus with arrow keys, Home and End', async () => {
    const w = make()
    const items = w.findAll('[role=menuitem]').map((i) => i.element as HTMLElement)
    items[0]!.focus()
    await w.find('[role=menu]').trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[1])
    await w.find('[role=menu]').trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(items.at(-1))
    await w.find('[role=menu]').trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0])
    await w.find('[role=menu]').trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items.at(-1))
    w.unmount()
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    const w = make()
    ;(w.findAll('[role=menuitem]')[1]!.element as HTMLElement).focus()
    await w.find('[role=menu]').trigger('keydown', { key: 'Escape' })
    expect(w.emitted('update:open')!.at(-1)).toEqual([false])
    expect(document.activeElement).toBe(w.find('[data-test=menu-trigger]').element)
    w.unmount()
  })

  it('opens from the keyboard with ArrowDown on the trigger', async () => {
    const w = make(false)
    await w.find('[data-test=menu-trigger]').trigger('keydown', { key: 'ArrowDown' })
    expect(w.emitted('update:open')![0]).toEqual([true])
    w.unmount()
  })

  it('emits the action item instead of navigating', async () => {
    const w = make()
    await w.findAll('[role=menuitem]').at(-1)!.trigger('click')
    expect(w.emitted('action')![0]![0]).toMatchObject({ action: true })
    w.unmount()
  })

  it('closes on an outside click', async () => {
    const w = make()
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(w.emitted('update:open')!.at(-1)).toEqual([false])
    w.unmount()
  })
})
