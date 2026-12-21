import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })

const files = walk('app').filter((f) => /\.(vue|ts)$/.test(f))
const read = (f: string) => readFileSync(f, 'utf8')
const offenders = (re: RegExp, skip: RegExp[] = []) =>
  files.filter((f) => !skip.some((s) => s.test(f)) && re.test(read(f)))

describe('design guard', () => {
  it('uses no glass cards in components or pages', () => {
    expect(offenders(/glass-card/)).toEqual([])
  })

  it('uses no raw palette classes, so every color comes from a theme token', () => {
    expect(
      offenders(
        /\b(?:bg|text|border|from|via|to)-(?:yellow|gray|orange|red|green|blue|purple)-\d{2,3}\b/,
      ),
    ).toEqual([])
  })

  it('uses no hard-coded hex colors outside the chart theme and icon tables', () => {
    const hex = /(?<![&\w])#[0-9a-fA-F]{6}\b|(?<![&\w])#[0-9a-fA-F]{3}\b(?![\w-])/
    const hits = offenders(hex, [/chartTheme\.ts$/]).filter((f) => {
      // href anchors such as "#main" are not colors
      return read(f)
        .split('\n')
        .some((line) => hex.test(line) && !/href|:to=|#main|`#|url\(#/.test(line))
    })
    expect(hits).toEqual([])
  })

  it('uses no text below 11px', () => {
    expect(offenders(/text-\[(?:[0-9]|10)px\]/)).toEqual([])
  })

  it('has no hover-only help text', () => {
    expect(offenders(/data-tooltip=/)).toEqual([])
  })

  it('uses no v-html', () => {
    expect(offenders(/v-html/)).toEqual([])
  })
})
