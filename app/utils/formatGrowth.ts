/** The backend clamps growth to ±999, so a value at the clamp means "at least". */
const CLAMP = 999

/** Formats a week-over-week growth value, for example `12.3%`, `999%+` or `-999%+`. */
export const formatGrowth = (value: number | null | undefined, digits = 1): string => {
  if (value == null || !Number.isFinite(value) || value === 0) return '0%'
  if (value >= CLAMP) return `${CLAMP}%+`
  if (value <= -CLAMP) return `-${CLAMP}%+`
  return `${Number(value.toFixed(digits))}%`
}
