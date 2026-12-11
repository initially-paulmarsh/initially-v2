import test from 'node:test'
import assert from 'node:assert/strict'
import { isTargetGridSolved, makeTargetGrid, saveMiniGameProgress } from '../src/lib/dailyMiniGames.js'
import { getMiniGameStats, recordMiniGameCompletions, recoverMiniGameCompletions } from '../src/lib/miniGameStats.js'

function installStorage() {
  const values = new Map()
  globalThis.localStorage = {
    get length() { return values.size },
    key: (index) => [...values.keys()][index],
    getItem: (key) => values.get(key),
    setItem: (key, value) => values.set(key, value),
  }
}

test('each mini-game gets a separate daily completion and streak', () => {
  installStorage()
  recordMiniGameCompletions('2026-12-09', { trail: true, grid: false })
  recordMiniGameCompletions('2026-12-10', { trail: true, grid: true })
  recordMiniGameCompletions('2026-12-10', { trail: true, grid: true })
  recordMiniGameCompletions('2027-01-03', { grid: true })
  assert.deepEqual(getMiniGameStats('2026-12-11'), {
    trail: { completed: 2, currentStreak: 2, bestStreak: 2 },
    grid: { completed: 1, currentStreak: 1, bestStreak: 1 },
  })
  assert.deepEqual(getMiniGameStats('2026-12-12').trail, {
    completed: 2, currentStreak: 0, bestStreak: 2,
  })
  recordMiniGameCompletions('2026-12-12', { trail: true })
  assert.deepEqual(getMiniGameStats('2026-12-12').trail, {
    completed: 3, currentStreak: 1, bestStreak: 2,
  })
})

test('daily streaks extend across New Year in either order', () => {
  installStorage()
  recordMiniGameCompletions('2027-01-01', { grid: true })
  recordMiniGameCompletions('2026-12-31', { grid: true })
  assert.deepEqual(getMiniGameStats('2027-01-02').grid, {
    completed: 2, currentStreak: 2, bestStreak: 2,
  })
})

test('completions saved before stats were introduced can be recovered once', () => {
  installStorage()
  const date = '2026-12-10'
  const puzzle = makeTargetGrid(date)
  const solution = Array.from({ length: 256 }, (_, value) => [
    value & 3, (value >> 2) & 3, (value >> 4) & 3, (value >> 6) & 3,
  ]).find((selection) => isTargetGridSolved(puzzle, selection))
  saveMiniGameProgress(date, { solvedClues: 3, path: [], selection: solution })
  recoverMiniGameCompletions('2026-12-09')
  assert.equal(getMiniGameStats(date).trail.completed, 0)
  recoverMiniGameCompletions('2026-12-11')
  recoverMiniGameCompletions('2026-12-11')
  const expected = { completed: 1, currentStreak: 1, bestStreak: 1 }
  assert.deepEqual(getMiniGameStats('2026-12-11'), { trail: expected, grid: expected })
})
