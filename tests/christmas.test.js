import test from 'node:test'
import assert from 'node:assert/strict'
import { isChristmasDate } from '../netlify/lib/promotion.js'
import { canPlayCategory } from '../src/lib/access.js'
import { restoreDailyProgress, saveDailyProgress } from '../src/lib/dailyProgress.js'
import { getUkDateString } from '../src/lib/ukDate.js'

test('The holiday offer includes both London date boundaries and runs through January', () => {
  for (const [instant, expected] of [
    ['2026-12-09T23:59:59Z', false],
    ['2026-12-10T00:00:00Z', true],
    ['2026-12-31T23:59:59Z', true],
    ['2027-01-01T00:00:00Z', true],
    ['2027-01-31T23:59:59Z', true],
    ['2027-02-01T00:00:00Z', false],
  ]) {
    assert.equal(isChristmasDate(getUkDateString(new Date(instant))), expected)
  }
  assert.equal(isChristmasDate('2026-12-10', { CHRISTMAS_START_DATE: '2026-12-12' }), false)
  assert.throws(() => isChristmasDate('2026-12-10', { CHRISTMAS_END_DATE: '2026-02-31' }))
})

test('temporary access supports guests and permanent invite access still works', () => {
  const puzzle = { category: 'song', is_free: true }
  assert.equal(canPlayCategory({ puzzle, profile: null }), true)
  puzzle.is_free = false
  assert.equal(canPlayCategory({ puzzle, profile: null }), false)
  assert.equal(canPlayCategory({ puzzle, profile: { invite_count: 1, unlocked_categories: ['song'] } }), true)
  assert.equal(canPlayCategory({ puzzle, profile: { invite_count: 3, unlocked_categories: [] } }), true)
})

test('progress restores only for matching date and scheduled puzzle', () => {
  const storage = new Map()
  globalThis.localStorage = { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) }
  const date = '2026-12-10'
  const puzzles = { movie: { daily_puzzle_id: 'a' }, song: { daily_puzzle_id: 'b' } }
  const initial = { movie: { attempts: 0 }, song: { attempts: 0 } }
  const saved = { movie: { attempts: 1, draft: ['The'] }, song: { attempts: 0 } }
  saveDailyProgress(date, puzzles, saved, 'movie')
  assert.deepEqual(restoreDailyProgress(date, puzzles, initial), { gameState: saved, activeCategory: 'movie' })
  assert.equal(restoreDailyProgress('2026-12-11', puzzles, initial), null)
  assert.deepEqual(restoreDailyProgress(date, { ...puzzles, movie: { daily_puzzle_id: 'replacement' } }, initial), {
    gameState: initial, activeCategory: null,
  })
})
