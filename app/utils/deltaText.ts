const CLAMP = 999

/** Signed text for a change, for example `12.3%`, `999%+` or `-4.1%` (sign handled by the caller). */
export const formatDeltaText = (
  value: number | null | undefined,
  suffix = '%',
  digits = 1,
): string => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'n/a'
  if (value >= CLAMP) return `${CLAMP}${suffix}+`
  if (value <= -CLAMP) return `-${CLAMP}${suffix}+`
  const n = Number(Math.abs(value).toFixed(digits))
  if (n === 0) return `0${suffix}`
  return `${value < 0 ? '-' : ''}${n}${suffix}`
}

export type DeltaDirection = 'up' | 'down' | 'flat' | 'none'

export const deltaDirection = (value: number | null | undefined): DeltaDirection => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'none'
  const rounded = Number(value.toFixed(1))
  return rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
}
