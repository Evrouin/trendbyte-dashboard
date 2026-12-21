/**
 * Parses the prose formula string returned by the API into display blocks.
 * Nothing here knows the formula in advance: equations are found by shape
 * (`identifier = expression`), so a changed formula still renders.
 */

export type MathNode =
  | { kind: 'num'; value: string }
  | { kind: 'ident'; name: string }
  | { kind: 'call'; name: string; args: MathNode[] }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/'; left: MathNode; right: MathNode }
  | { kind: 'neg'; arg: MathNode }
  | { kind: 'group'; expr: MathNode }

export type FormulaBlock =
  | { type: 'prose'; text: string }
  | {
      type: 'equation'
      lhs: string
      rhs: string
      /** Parsed right-hand side, or null when it could not be parsed. */
      ast: MathNode | null
      /** Plain text of the whole equation, `lhs = rhs`. */
      source: string
      note?: string
    }

type Token = { t: 'num'; v: string } | { t: 'id'; v: string } | { t: 'op'; v: string }

const MAX_DEPTH = 64

function tokenize(src: string): Token[] | null {
  const tokens: Token[] = []
  const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_]*)|([-+*/(),]))/y
  let pos = 0
  while (pos < src.length) {
    if (/^\s*$/.test(src.slice(pos))) break
    re.lastIndex = pos
    const m = re.exec(src)
    if (!m) return null
    if (m[1] !== undefined) tokens.push({ t: 'num', v: m[1] })
    else if (m[2] !== undefined) tokens.push({ t: 'id', v: m[2] })
    else tokens.push({ t: 'op', v: m[3] as string })
    pos = re.lastIndex
  }
  return tokens
}

class ParseError extends Error {}

/** Parses an arithmetic expression. Returns null on any failure. */
export function parseExpression(src: string): MathNode | null {
  try {
    const tokens = tokenize(src)
    if (!tokens || tokens.length === 0) return null
    let i = 0
    let depth = 0
    const peek = () => tokens[i]
    const isOp = (v: string) => {
      const tk = tokens[i]
      return tk !== undefined && tk.t === 'op' && tk.v === v
    }
    const expect = (v: string) => {
      if (!isOp(v)) throw new ParseError(`expected ${v}`)
      i++
    }

    const expr = (): MathNode => {
      if (++depth > MAX_DEPTH) throw new ParseError('too deep')
      let left = term()
      while (isOp('+') || isOp('-')) {
        const op = (tokens[i++] as Token).v as '+' | '-'
        left = { kind: 'binary', op, left, right: term() }
      }
      depth--
      return left
    }
    const term = (): MathNode => {
      let left = unary()
      while (isOp('*') || isOp('/')) {
        const op = (tokens[i++] as Token).v as '*' | '/'
        left = { kind: 'binary', op, left, right: unary() }
      }
      return left
    }
    const unary = (): MathNode => {
      if (isOp('-')) {
        i++
        if (++depth > MAX_DEPTH) throw new ParseError('too deep')
        const arg = unary()
        depth--
        return { kind: 'neg', arg }
      }
      return primary()
    }
    const primary = (): MathNode => {
      const tk = peek()
      if (!tk) throw new ParseError('unexpected end')
      if (tk.t === 'num') {
        i++
        return { kind: 'num', value: tk.v }
      }
      if (tk.t === 'id') {
        i++
        if (isOp('(')) {
          i++
          const args: MathNode[] = []
          if (!isOp(')')) {
            args.push(expr())
            while (isOp(',')) {
              i++
              args.push(expr())
            }
          }
          expect(')')
          return { kind: 'call', name: tk.v, args }
        }
        return { kind: 'ident', name: tk.v }
      }
      if (tk.v === '(') {
        i++
        const inner = expr()
        expect(')')
        return { kind: 'group', expr: inner }
      }
      throw new ParseError(`unexpected ${tk.v}`)
    }

    const result = expr()
    if (i !== tokens.length) return null
    return result
  } catch {
    return null
  }
}

/** Index of the first comma at parenthesis depth 0, or -1. */
function topLevelComma(s: string): number {
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '(') depth++
    else if (c === ')') depth = Math.max(0, depth - 1)
    else if (c === ',' && depth === 0) return i
  }
  return -1
}

function splitSentences(text: string): string[] {
  // A period only ends a sentence when whitespace follows, so 1.5 survives.
  return text
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

const EQ_START = /(?<![A-Za-z0-9_.])([A-Za-z_][A-Za-z0-9_]*)\s*=(?![=>])\s*/g

function cleanNote(raw: string): string | undefined {
  let n = raw
    .replace(/^[\s,;]+/, '')
    .replace(/[\s.]+$/, '')
    .trim()
  n = n.replace(/^and\s+/i, '').trim()
  if (n === '' || /^and$/i.test(n)) return undefined
  return n
}

function parseSentence(sentence: string): FormulaBlock[] {
  const starts: { lhs: string; at: number; bodyAt: number }[] = []
  for (const m of sentence.matchAll(EQ_START)) {
    starts.push({ lhs: m[1] as string, at: m.index, bodyAt: m.index + m[0].length })
  }
  if (starts.length === 0) return [{ type: 'prose', text: sentence }]

  const blocks: FormulaBlock[] = []
  const lead = sentence.slice(0, starts[0]!.at).trim()
  if (lead) blocks.push({ type: 'prose', text: lead })

  starts.forEach((st, idx) => {
    const next = starts[idx + 1]
    let segment = sentence.slice(st.bodyAt, next ? next.at : sentence.length)
    if (!next) segment = segment.replace(/\.\s*$/, '')
    const comma = topLevelComma(segment)
    const rhs = (comma === -1 ? segment : segment.slice(0, comma)).trim()
    const leftover = comma === -1 ? '' : segment.slice(comma + 1)
    const note = cleanNote(leftover)
    const block: FormulaBlock = {
      type: 'equation',
      lhs: st.lhs,
      rhs,
      ast: parseExpression(rhs),
      source: `${st.lhs} = ${rhs}`,
    }
    if (note) block.note = note
    blocks.push(block)
  })
  return blocks
}

/** Splits the formula text into prose and equation blocks, in text order. */
export function parseFormulaText(text: string): FormulaBlock[] {
  try {
    return splitSentences(text ?? '').flatMap(parseSentence)
  } catch {
    const t = (text ?? '').trim()
    return t ? [{ type: 'prose', text: t }] : []
  }
}
