import { describe, it, expect } from 'vitest'
import {
  getTechIconSources,
  getTechIconUrl,
  markIconFailed,
  simpleIconSlug,
} from '../app/utils/techIcons'

describe('getTechIconSources', () => {
  it('prefers the colour Devicon and adds Simple Icons as the last backup', () => {
    const [first, ...rest] = getTechIconSources('Python')
    expect(first!.url).toContain('devicon')
    expect(first!.mono).toBeUndefined()
    expect(rest.at(-1)!.url).toContain('simple-icons')
  })

  it('inverts black Devicon logos on dark themes but not colored ones', () => {
    expect(getTechIconSources('Rust')[0]).toMatchObject({ mono: true })
    expect(getTechIconSources('GitHub')[0]).toMatchObject({ mono: true })
    expect(getTechIconSources('Python')[0]!.mono).toBeUndefined()
  })

  it('uses LobeHub for AI brands that Devicon does not have', () => {
    const claude = getTechIconSources('Claude')[0]!
    expect(claude.url).toContain('lobehub')
    expect(claude.url).toContain('claude-color')
    expect(claude.mono).toBe(false)
  })

  it('marks single-colour artwork so it can be inverted on the dark theme', () => {
    expect(getTechIconSources('OpenAI')[0]).toMatchObject({ mono: true })
    expect(getTechIconSources('Anthropic')[0]).toMatchObject({ mono: true })
  })

  it('falls back to a Simple Icons slug derived from the name', () => {
    expect(getTechIconSources('Terraform').map((s) => s.url)).toEqual([
      expect.stringContaining('simple-icons@16/icons/terraform.svg'),
    ])
  })

  it('has no broken Devicon entries for names Devicon lacks', () => {
    for (const name of ['OpenAI', 'Anthropic', 'Bitcoin']) {
      expect(getTechIconSources(name).some((s) => s.url.includes('/devicon/'))).toBe(false)
    }
  })

  it('skips sources that already failed in this session', () => {
    const before = getTechIconSources('Zebra Mussel Framework')
    expect(before).toHaveLength(1)
    markIconFailed(before[0]!.url)
    expect(getTechIconSources('Zebra Mussel Framework')).toEqual([])
    expect(getTechIconUrl('Zebra Mussel Framework')).toBeNull()
  })
})

describe('simpleIconSlug', () => {
  it('follows the Simple Icons naming rules', () => {
    expect(simpleIconSlug('C++')).toBe('cplusplus')
    expect(simpleIconSlug('C#')).toBe('csharp')
    expect(simpleIconSlug('.NET')).toBe('dotnet')
    expect(simpleIconSlug('Node.js')).toBe('nodedotjs')
    expect(simpleIconSlug('Hugging Face')).toBe('huggingface')
    expect(simpleIconSlug('macOS')).toBe('macos')
  })
})
