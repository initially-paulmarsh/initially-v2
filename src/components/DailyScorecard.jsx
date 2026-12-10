import { useState } from 'react'
import { CATEGORY_ICON, CATEGORY_LABEL } from '../lib/categoryTheme'
import { copyText } from '../lib/shareLinks'

function DailyScorecard({ date, categories, gameState, lockedCategories, activeCategory, onSelect }) {
  const [shareStatus, setShareStatus] = useState('')
  const [manualShare, setManualShare] = useState('')
  const solved = categories.filter((category) => gameState[category]?.status === 'won').length
  const finished = categories.filter((category) =>
    ['won', 'lost'].includes(gameState[category]?.status),
  ).length
  const complete = categories.length === 4 && finished === categories.length

  async function shareResult() {
    const lines = categories.map((category) => {
      const game = gameState[category]
      const outcome = game.status === 'won' ? `Solved in ${game.attempts}` : 'Unsolved'
      return `${CATEGORY_ICON[category]} ${CATEGORY_LABEL[category]} · ${outcome}`
    })
    const shareText = ['Initially · ' + date, `${solved}/4 solved`, ...lines, '', 'https://www.initially-app.com'].join('\n')
    if (navigator.share) {
      try {
        await navigator.share({ text: shareText })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    const copied = await copyText(shareText)
    setShareStatus(copied ? 'Result copied' : 'Select and copy your result below.')
    setManualShare(copied ? '' : shareText)
  }

  return (
    <aside className="daily-scorecard" aria-labelledby="scorecard-title">
      <div className="scorecard-heading">
        <h2 id="scorecard-title">Today’s scorecard</h2>
        <span>{solved}/{categories.length} solved</span>
      </div>
      <div className="scorecard-meter" aria-hidden="true">
        {categories.map((category) => <span key={category} data-status={gameState[category]?.status} />)}
      </div>
      <div className="scorecard-list">
        {categories.map((category) => {
          const game = gameState[category]
          const status = game?.status === 'won' ? 'Solved'
            : game?.status === 'lost' ? 'Unsolved'
              : lockedCategories.has(category) ? 'Locked'
                : game?.attempts || game?.revealedHints.some(Boolean) ? 'In progress' : 'Ready to play'
          return (
            <button
              type="button"
              className="scorecard-tile"
              key={category}
              aria-pressed={category === activeCategory}
              data-status={game?.status}
              onClick={() => onSelect(category)}
            >
              <span className="scorecard-icon" aria-hidden="true">{CATEGORY_ICON[category]}</span>
              <span>{CATEGORY_LABEL[category]}<small>{status}</small></span>
            </button>
          )
        })}
      </div>
      {complete && (
        <>
          <button type="button" className="game-primary w-full" onClick={shareResult}>Share daily result</button>
          <p role="status">{shareStatus}</p>
          {manualShare && <textarea aria-label="Daily result" className="guess-word mt-2 min-h-32 w-full" readOnly value={manualShare} />}
        </>
      )}
    </aside>
  )
}

export default DailyScorecard
