import { getHintTiers } from '../lib/hints'

function HintPanel({ puzzle, revealedHints, onReveal }) {
  const tiers = getHintTiers(puzzle)
  const next = revealedHints.findIndex((revealed) => !revealed)

  return (
    <div className="hint-panel">
      <div aria-live="polite">
        {tiers.map((tier, index) => revealedHints[index] && (
          <p key={tier.order} className="game-hint"><strong>{tier.label}</strong> {tier.value}</p>
        ))}
      </div>
      {next >= 0 && next < tiers.length && (
        <button type="button" className="game-secondary" onClick={() => onReveal(next)}>
          Reveal hint {next + 1}
        </button>
      )}
    </div>
  )
}

export default HintPanel
