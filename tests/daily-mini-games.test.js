import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isTargetGridSolved,
  makeInitialsTrail,
  makeTargetGrid,
  neighboringTiles,
  restoreMiniGameProgress,
  saveMiniGameProgress,
} from '../src/lib/dailyMiniGames.js'

function calendarDate(offset) {
  return new Date(Date.UTC(2026, 11, 10 + offset)).toISOString().slice(0, 10)
}

function findWord(letters, answer, path = []) {
  if (path.length === answer.length) return path
  for (const [index, letter] of letters.entries()) {
    if (letter !== answer[path.length] || path.includes(index)) continue
    if (path.length && !neighboringTiles(path.at(-1), index)) continue
    const solution = findWord(letters, answer, [...path, index])
    if (solution) return solution
  }
  return null
}

test('daily letter trails are repeatable and every clue has a valid path', () => {
  assert.equal(neighboringTiles(3, 4), false)
  assert.equal(neighboringTiles(0, 5), false)
  assert.equal(neighboringTiles(0, 4), true)

  const themes = new Set()
  for (let day = 0; day < 365; day++) {
    const date = calendarDate(day)
    const trail = makeInitialsTrail(date)
    assert.deepEqual(makeInitialsTrail(date), trail)
    assert.equal(trail.letters.length, 16)
    assert.equal(trail.clues.length, 3)
    trail.clues.forEach(({ answer }) => assert.ok(findWord(trail.letters, answer), `${date}: ${answer}`))
    if (day < 32) themes.add(trail.theme)
  }
  assert.equal(themes.size, 32)
})

test('daily number grids have exactly one solution and distinguish calendar dates', () => {
  for (let day = 0; day < 730; day++) {
    const date = calendarDate(day)
    const puzzle = makeTargetGrid(date)
    assert.deepEqual(makeTargetGrid(date), puzzle)
    let solutions = 0
    for (let number = 0; number < 256; number++) {
      const columns = [number & 3, (number >> 2) & 3, (number >> 4) & 3, (number >> 6) & 3]
      if (isTargetGridSolved(puzzle, columns)) solutions++
    }
    assert.equal(solutions, 1, date)
    assert.equal(isTargetGridSolved(puzzle, [0, 0, 1, 2]), false)
    assert.equal(isTargetGridSolved(puzzle, [0, 1, null, 2]), false)
  }
  assert.notDeepEqual(makeTargetGrid(calendarDate(0)), makeTargetGrid(calendarDate(1)))
})

test('daily mini-game progress survives on the same date and resets the next day', () => {
  const local = new Map()
  globalThis.localStorage = { getItem: (key) => local.get(key), setItem: (key, value) => local.set(key, value) }
  const today = calendarDate(0)
  const progress = { solvedClues: 1, path: [0, 1, 5], selection: [1, null, 2, null] }
  const empty = { solvedClues: 0, path: [], selection: [null, null, null, null] }
  saveMiniGameProgress(today, progress)
  assert.deepEqual(restoreMiniGameProgress(today), progress)
  assert.deepEqual(restoreMiniGameProgress(calendarDate(1)), empty)
  saveMiniGameProgress(today, { solvedClues: 9, path: [0, 5], selection: [0, 0, 1, 2] })
  assert.deepEqual(restoreMiniGameProgress(today), empty)
})
