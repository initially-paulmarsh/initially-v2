import { MINI_GAME_TITLES, isTargetGridSolved, makeTargetGrid, readMiniGameProgress } from './dailyMiniGames.js'

const PREFIX = 'initially_mini_game_completion_v1:'
const DAY_MS = 86_400_000

function dateNumber(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const parsed = new Date(date + 'T00:00:00Z')
  if (Number.isNaN(+parsed) || parsed.toISOString().slice(0, 10) !== date) return null
  return +parsed / DAY_MS
}

function recordCompletion(game, date) {
  if (!Object.hasOwn(MINI_GAME_TITLES, game) || dateNumber(date) === null) return

  try {
    // One idempotent key per game and day keeps separate completions from
    // overwriting each other if two tabs are open.
    const key = `${PREFIX}${game}:${date}`
    if (localStorage.getItem(key) !== '1') localStorage.setItem(key, '1')
  } catch {
    // A blocked or full local store does not prevent play.
  }
}

export function recordMiniGameCompletions(date, completed) {
  for (const [game, done] of Object.entries(completed)) {
    if (done) recordCompletion(game, date)
  }
}

export function recoverMiniGameCompletions(today) {
  const saved = readMiniGameProgress()
  if (!saved || dateNumber(saved.date) === null || saved.date > today) return

  recordMiniGameCompletions(saved.date, {
    trail: saved.progress.solvedClues === 3,
    grid: isTargetGridSolved(makeTargetGrid(saved.date), saved.progress.selection),
  })
}

function summarize(days, today) {
  days.sort((a, b) => a - b)
  let bestStreak = 0
  let run = 0
  let previous = null
  for (const day of days) {
    run = previous !== null && day === previous + 1 ? run + 1 : 1
    bestStreak = Math.max(bestStreak, run)
    previous = day
  }

  return {
    completed: days.length,
    currentStreak: previous !== null && today <= previous + 1 ? run : 0,
    bestStreak,
  }
}

export function getMiniGameStats(date) {
  const today = dateNumber(date)
  const daysByGame = Object.fromEntries(Object.keys(MINI_GAME_TITLES).map((game) => [game, []]))
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index)
      if (!key?.startsWith(PREFIX) || localStorage.getItem(key) !== '1') continue
      const [game, date] = key.slice(PREFIX.length).split(':')
      const day = dateNumber(date)
      if (Object.hasOwn(daysByGame, game) && day !== null && today !== null && day <= today) {
        daysByGame[game].push(day)
      }
    }
  } catch {
    // Return any stats we could read.
  }
  return Object.fromEntries(
    Object.entries(daysByGame).map(([game, days]) => [game, summarize(days, today)]),
  )
}
