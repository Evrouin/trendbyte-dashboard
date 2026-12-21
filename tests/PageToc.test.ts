import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PageToc from '../app/components/PageToc.vue'

const ITEMS = [
  { id: 'score', title: 'Score' },
  { id: 'history', title: 'History' },
  { id: 'related', title: 'Related' },
]

let tops: Record<string, number> = {}
let bottom = false
const scrollIntoView = vi.fn()
let reduced = false

beforeEach(() => {
  tops = { score: -400, history: 300, related: 900 }
  bottom = false
  reduced = false
  scrollIntoView.mockClear()
  for (const item of ITEMS) {
    const el = document.createElement('section')
    el.id = item.id
    el.getBoundingClientRect = () => ({ top: tops[item.id] }) as DOMRect
    el.scrollIntoView = scrollIntoView
    document.body.appendChild(el)
  }
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(0)
    return 0
  })
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    configurable: true,
    get: () => (bottom ? 1000 : 5000),
  })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => (bottom ? 200 : 0) })
  history.replaceState(null, '', '/')
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

const mountToc = () => mount(PageToc, { props: { items: ITEMS }, attachTo: document.body })
const active = (w: ReturnType<typeof mountToc>) =>
  w
    .findAll('[data-test=toc-link]')
    .find((a) => a.attributes('aria-current'))
    ?.text()
const scrollEvent = async (w: ReturnType<typeof mountToc>) => {
  window.dispatchEvent(new Event('scroll'))
  await w.vm.$nextTick()
}

describe('PageToc', () => {
  it('stays pinned beside the article on large screens and scrolls itself when tall', () => {
    const cls = mountToc().find('[data-test=toc]').classes().join(' ')
    expect(cls).toContain('lg:sticky')
    expect(cls).toContain('lg:top-24')
    expect(cls).toContain('lg:self-start')
    expect(cls).toContain('lg:max-h-[calc(100vh-7rem)]')
    expect(cls).toContain('lg:overflow-y-auto')
  })

  it('highlights the last section whose heading has reached the top', async () => {
    const w = mountToc()
    expect(active(w)).toBe('Score')
    tops = { score: -900, history: -300, related: 60 }
    await scrollEvent(w)
    expect(active(w)).toBe('Related')
  })

  it('highlights the last section at the bottom of the page', async () => {
    const w = mountToc()
    tops = { score: -900, history: -500, related: 300 }
    bottom = true
    await scrollEvent(w)
    expect(active(w)).toBe('Related')
  })

  it('keeps a clicked section active at the bottom until the reader scrolls on', async () => {
    const w = mountToc()
    bottom = true
    await w.findAll('[data-test=toc-link]')[1]!.trigger('click')
    await scrollEvent(w)
    expect(active(w)).toBe('History')
    window.dispatchEvent(new Event('wheel'))
    await scrollEvent(w)
    expect(active(w)).toBe('Related')
  })

  it('scrolls smoothly to the section and keeps the hash', async () => {
    const w = mountToc()
    const link = w.findAll('[data-test=toc-link]')[1]!
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    link.element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    expect(location.hash).toBe('#history')
  })

  it('jumps without animation when the reader prefers reduced motion', () => {
    reduced = true
    const w = mountToc()
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    w.findAll('[data-test=toc-link]')[1]!.element.dispatchEvent(event)
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' })
  })

  it('waits for the open menu to close before scrolling, so the target is not measured too early', async () => {
    vi.useFakeTimers()
    const w = mountToc()
    await w.find('[data-test=toc-toggle]').trigger('click')
    await w.findAll('[data-test=toc-link]')[2]!.trigger('click')
    expect(w.find('[data-test=toc-toggle]').attributes('aria-expanded')).toBe('false')
    expect(scrollIntoView).not.toHaveBeenCalled()
    vi.advanceTimersByTime(250)
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    vi.useRealTimers()
  })

  it('is a collapsible menu on small screens that slides and closes after a choice', async () => {
    const w = mountToc()
    const toggle = w.find('[data-test=toc-toggle]')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.classes()).toContain('lg:hidden')
    const panel = w.find('[data-test=toc-panel]')
    expect(panel.classes()).toContain('invisible')
    expect(panel.classes().join(' ')).toContain('transition-[grid-template-rows')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(panel.classes()).toContain('grid-rows-[1fr]')
    expect(panel.classes()).not.toContain('invisible')
    expect(toggle.attributes('aria-controls')).toBe(w.find('[data-test=toc-list]').attributes('id'))
    await w.findAll('[data-test=toc-link]')[0]!.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
  })
})
