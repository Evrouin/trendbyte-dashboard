import { describe, it, expect } from 'vitest'
import {
  buildPredictionRows,
  evidenceFor,
  relativeDay,
  sharedModel,
} from '../app/utils/predictionsTable'

const NOW = Date.parse('2026-03-10T12:00:00Z')
const p = (over: Record<string, unknown> = {}) =>
  ({
    name: 'Bun',
    confidence: 0.3,
    confidence_label: 'high',
    source: 'model',
    model_version: 'trend:v2',
    reasons: ['Mentions tripled', 'Seen on 3 sources'],
    signals: ['model'],
    url: '',
    predicted_at: '2026-03-10T00:00:00Z',
    rank: 1,
    ...over,
  }) as never

describe('predictions table helpers', () => {
  it('builds rows with strength from the API, times the base rate and the reasons', () => {
    const [row] = buildPredictionRows([p()], 0.1, NOW)
    expect(row).toMatchObject({
      rank: 1,
      name: 'Bun',
      strength: 'High',
      probability: 0.3,
      predicted: 'today',
      why: 'Mentions tripled; Seen on 3 sources',
      model: 'trend:v2',
    })
    expect(row!.times).toBeCloseTo(3)
  })

  it('has no strength without a label and no multiple without a base rate', () => {
    const [row] = buildPredictionRows([p({ confidence_label: undefined })], null, NOW)
    expect(row!.strength).toBeNull()
    expect(row!.times).toBeNull()
  })

  it('falls back to list position for rank and to signals for rule rows', () => {
    const rows = buildPredictionRows(
      [p({ rank: undefined, source: 'rule', reasons: [], signals: ['new_multi_source'] })],
      null,
      NOW,
    )
    expect(rows[0]!.rank).toBe(1)
    expect(rows[0]!.why).toBe('New across multiple sources')
  })

  it('describes ages in days', () => {
    expect(relativeDay('2026-03-09T12:00:00Z', NOW)).toBe('yesterday')
    expect(relativeDay('2026-03-05T12:00:00Z', NOW)).toBe('5 days ago')
    expect(relativeDay('nope', NOW)).toBe('n/a')
  })

  it('finds the model that every row shares', () => {
    const same = buildPredictionRows([p(), p({ name: 'Zig' })], 0.1, NOW)
    expect(sharedModel(same)).toBe('trend:v2')
    const mixed = buildPredictionRows([p(), p({ model_version: 'rule:x' })], 0.1, NOW)
    expect(sharedModel(mixed)).toBeNull()
  })

  it('uses the record of the model behind the predictions, never another model', () => {
    const record = {
      models: [
        { model_version: 'rule:a', hits: 3, resolved: 20, precision: 0.15 },
        { model_version: 'trend:v2', hits: 9, resolved: 40, precision: 0.225 },
      ],
    } as never
    expect(evidenceFor(record, 'trend:v2')).toMatchObject({
      model: 'trend:v2',
      hits: 9,
      small: false,
    })
    expect(evidenceFor(record, 'rule:a')!.small).toBe(true)
    const none = evidenceFor(record, 'trend:v3')!
    expect(none).toMatchObject({ model: 'trend:v3', resolved: 0 })
    expect(none.text).toBe('no predictions have resolved yet')
  })

  it('says a model has no results yet when it is listed without resolved predictions', () => {
    const record = {
      models: [{ model_version: 'trend:v2', hits: 0, resolved: 0, precision: null }],
    } as never
    expect(evidenceFor(record, 'trend:v2')!.resolved).toBe(0)
  })

  it('falls back to the first model with results only when the model is unknown', () => {
    const record = {
      models: [
        { model_version: 'empty', hits: 0, resolved: 0, precision: null },
        { model_version: 'rule:a', hits: 3, resolved: 20, precision: 0.15 },
      ],
    } as never
    expect(evidenceFor(record, null)!.model).toBe('rule:a')
    expect(evidenceFor({ models: [] } as never, null)).toBeNull()
    expect(evidenceFor(null, null)).toBeNull()
  })
})
