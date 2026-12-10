function validateDate(value, name) {
  const parsed = new Date(value + 'T00:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(+parsed) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`${name} must be a valid YYYY-MM-DD date`)
  }
}

export function isChristmasDate(date, {
  CHRISTMAS_START_DATE: start = '2026-12-10',
  CHRISTMAS_END_DATE: end = '2026-12-31',
} = {}) {
  validateDate(start, 'CHRISTMAS_START_DATE')
  validateDate(end, 'CHRISTMAS_END_DATE')
  if (start > end) throw new Error('CHRISTMAS_START_DATE must be on or before CHRISTMAS_END_DATE')
  return start <= date && date <= end
}
