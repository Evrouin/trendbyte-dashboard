import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch } from 'vue'

vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)

import TechIcon from '../app/components/TechIcon.vue'

describe('TechIcon', () => {
  it('moves to the next backup source when an image fails to load', async () => {
    const w = mount(TechIcon, { props: { name: 'Gemini' } })
    expect(w.find('img').attributes('src')).toContain('lobehub')
    await w.find('img').trigger('error')
    expect(w.find('img').attributes('src')).toContain('simple-icons')
  })

  it('shows the generic glyph once every source has failed', async () => {
    const w = mount(TechIcon, { props: { name: 'Qwen' } })
    for (let i = 0; i < 3 && w.find('img').exists(); i++) await w.find('img').trigger('error')
    expect(w.find('img').exists()).toBe(false)
    expect(w.find('svg').exists()).toBe(true)
  })

  it('flags single-colour icons for inversion', () => {
    const w = mount(TechIcon, { props: { name: 'OpenAI' } })
    expect(w.find('img').classes()).toContain('tech-icon-mono')
  })

  it('does not invert full-colour icons', () => {
    const w = mount(TechIcon, { props: { name: 'Python' } })
    expect(w.find('img').classes()).not.toContain('tech-icon-mono')
  })
})
