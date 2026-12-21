import { describe, it, expect } from 'vitest'
import { parseExpression, parseFormulaText, type MathNode } from '../app/utils/formulaMath'

const REAL_FORMULA =
  'For each approved technology, compare its discussion mentions in the last 7 days (r) with its weekly average over the 28 days before that (baseline b). The baseline is rescaled by how much total volume across all technologies changed, so a general increase in collection does not count as growth. lift = log2((r + 2) / (b + 2)). volume = r / (r + 5), which discounts small counts. diversity = 0.5 + 0.5 * min(sources, 3) / 3. quality = 0.5 + 0.5 * the mentions-weighted mean of the per-source score percentile. raw = max(lift, 0) * volume * diversity * quality, and score = 100 * (1 - exp(-raw / 1.5)), a number from 0 to 100. A technology is scored only with at least 5 mentions in the last 7 days on at least 2 different days. Growth % compares the last 7 days with the 7 days before, capped at +/-999.'

describe('parseFormulaText (real formula)', () => {
  const blocks = parseFormulaText(REAL_FORMULA)
  const eqs = blocks.filter((b) => b.type === 'equation')

  it('has the expected block order', () => {
    expect(blocks.map((b) => b.type)).toEqual([
      'prose',
      'prose',
      'equation',
      'equation',
      'equation',
      'equation',
      'equation',
      'equation',
      'prose',
      'prose',
    ])
  })

  it('finds the six equations in text order', () => {
    expect(eqs.map((e) => e.lhs)).toEqual([
      'lift',
      'volume',
      'diversity',
      'quality',
      'raw',
      'score',
    ])
  })

  it('keeps sources and does not split inside 1.5', () => {
    expect(eqs[0]!.source).toBe('lift = log2((r + 2) / (b + 2))')
    expect(eqs[2]!.source).toBe('diversity = 0.5 + 0.5 * min(sources, 3) / 3')
    expect(eqs[4]!.source).toBe('raw = max(lift, 0) * volume * diversity * quality')
    expect(eqs[5]!.source).toBe('score = 100 * (1 - exp(-raw / 1.5))')
  })

  it('extracts notes and drops the lone "and"', () => {
    expect(eqs.map((e) => e.note)).toEqual([
      undefined,
      'which discounts small counts',
      undefined,
      undefined,
      undefined,
      'a number from 0 to 100',
    ])
  })

  it('leaves prose blocks as text', () => {
    const prose = blocks.filter((b) => b.type === 'prose')
    expect(prose[0]!.text).toMatch(/^For each approved technology/)
    expect(prose[1]!.text).toMatch(/^The baseline is rescaled/)
    expect(prose[2]!.text).toMatch(/^A technology is scored only/)
    expect(prose[3]!.text).toMatch(/^Growth %/)
  })

  it('parses all equations except the prose-only quality one', () => {
    expect(eqs.map((e) => e.ast !== null)).toEqual([true, true, true, false, true, true])
  })

  it('keeps raw text for the unparseable equation', () => {
    expect(eqs[3]!.source).toBe(
      'quality = 0.5 + 0.5 * the mentions-weighted mean of the per-source score percentile',
    )
  })
})

describe('parseFormulaText (other input)', () => {
  it('renders a changed formula without code changes', () => {
    const b = parseFormulaText('Intro text. alpha = max(x, 1) / 2, and beta = alpha + 1, scaled.')
    expect(b.map((x) => x.type)).toEqual(['prose', 'equation', 'equation'])
    expect(b[2]).toMatchObject({ lhs: 'beta', note: 'scaled' })
  })

  it('keeps leading prose before the first equation', () => {
    const b = parseFormulaText('Then x = 1.')
    expect(b[0]).toEqual({ type: 'prose', text: 'Then' })
    expect(b[1]).toMatchObject({ type: 'equation', lhs: 'x', source: 'x = 1' })
  })

  it('never throws on odd input', () => {
    expect(parseFormulaText('')).toEqual([])
    expect(() => parseFormulaText('a = ((( , = =')).not.toThrow()
  })
})

describe('parseExpression', () => {
  const num = (value: string): MathNode => ({ kind: 'num', value })
  const id = (name: string): MathNode => ({ kind: 'ident', name })

  it('respects precedence', () => {
    expect(parseExpression('1 + 2 * 3')).toEqual({
      kind: 'binary',
      op: '+',
      left: num('1'),
      right: { kind: 'binary', op: '*', left: num('2'), right: num('3') },
    })
  })

  it('is left associative', () => {
    expect(parseExpression('a - b - c')).toEqual({
      kind: 'binary',
      op: '-',
      left: { kind: 'binary', op: '-', left: id('a'), right: id('b') },
      right: id('c'),
    })
  })

  it('parses groups and nested calls', () => {
    expect(parseExpression('log2((r + 2) / x)')).toMatchObject({
      kind: 'call',
      name: 'log2',
      args: [{ kind: 'binary', op: '/', left: { kind: 'group' } }],
    })
    expect(parseExpression('max(min(a, b), 0)')).toMatchObject({
      kind: 'call',
      name: 'max',
      args: [{ kind: 'call', name: 'min', args: [id('a'), id('b')] }, num('0')],
    })
  })

  it('parses unary minus', () => {
    expect(parseExpression('-raw / 1.5')).toEqual({
      kind: 'binary',
      op: '/',
      left: { kind: 'neg', arg: id('raw') },
      right: num('1.5'),
    })
    expect(parseExpression('1 - -x')).toMatchObject({ op: '-', right: { kind: 'neg' } })
  })

  it.each(['', '1 +', '(1 + 2', '1 2', 'the mean of x', 'max(1,', 'a ^ b', '1 + )', '2 * * 3'])(
    'returns null for %j',
    (src) => {
      expect(parseExpression(src)).toBeNull()
    },
  )

  it('returns null instead of overflowing on deep nesting', () => {
    expect(parseExpression('('.repeat(5000) + '1' + ')'.repeat(5000))).toBeNull()
  })
})
