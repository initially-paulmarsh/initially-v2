const STORAGE_KEY = 'initially_daily_progress_v1'

export function restoreDailyProgress(date, puzzles, initialState) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved?.date !== date) return null

    const gameState = { ...initialState }
    for (const [category, puzzle] of Object.entries(puzzles)) {
      if (saved.puzzleIds?.[category] === puzzle.daily_puzzle_id && saved.gameState?.[category]) {
        gameState[category] = saved.gameState[category]
      }
    }
    const activeCategory = saved.puzzleIds?.[saved.activeCategory] === puzzles[saved.activeCategory]?.daily_puzzle_id
      && puzzles[saved.activeCategory] ? saved.activeCategory : null
    return { gameState, activeCategory }
  } catch {
    return null
  }
}

export function saveDailyProgress(date, puzzles, gameState, activeCategory) {
  try {
    const puzzleIds = Object.fromEntries(
      Object.entries(puzzles).map(([category, puzzle]) => [category, puzzle.daily_puzzle_id]),
    )
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ date, puzzleIds, gameState, activeCategory }))
  } catch {
    // The puzzle remains playable when browser storage is unavailable.
  }
}
