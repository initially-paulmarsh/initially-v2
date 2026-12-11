import { useState } from 'react'
import { CATEGORY_ICON, CATEGORY_LABEL } from '../lib/categoryTheme'
import { copyText } from '../lib/shareLinks'

function DailyResultShare({ date, categories, gameState }) {
  const [shareStatus, setShareStatus] = useState('')
  const [manualShare, setManualShare] = useState('')
  const solved = categories.filter((category) => gameState[category].status === 'won').length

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
    <div className="daily-result-share">
      <button type="button" className="game-primary w-full" onClick={shareResult}>
        Share daily result · {solved}/{categories.length} solved
      </button>
      {shareStatus && <p role="status">{shareStatus}</p>}
      {manualShare && <textarea aria-label="Daily result" className="guess-word" readOnly value={manualShare} />}
    </div>
  )
}

export default DailyResultShare
