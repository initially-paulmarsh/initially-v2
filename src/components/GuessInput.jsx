import { useEffect, useRef, useState } from 'react'

// lockedWords: array (length wordCount) of the correct word once that
// position has been solved, or null while still open. Solved positions
// render as static locked cells; only open positions are editable, and only
// those clear after each submit — the grid persists and improves in place
// rather than stacking a new row per attempt.
function GuessInput({ wordCount, lockedWords, values, onDraftChange, onSubmit, disabled, attempts }) {
  const [shaking, setShaking] = useState(false)
  const inputRefs = useRef([])
  const shakeTimeout = useRef(null)

  useEffect(() => () => clearTimeout(shakeTimeout.current), [])

  function openIndices() {
    const indices = []
    for (let i = 0; i < wordCount; i++) {
      if (!lockedWords[i]) indices.push(i)
    }
    return indices
  }

  function focusInput(index) {
    inputRefs.current[index]?.focus()
  }

  function updateValue(index, value) {
    const next = [...values]
    next[index] = value
    onDraftChange(next)
  }

  function handlePaste(e, index) {
    const words = e.clipboardData.getData('text').trim().split(/\s+/)
    if (words.length < 2) return
    const open = openIndices()
    const targets = words.length === wordCount
      ? open.map((slot) => [slot, words[slot]])
      : open.slice(open.indexOf(index), open.indexOf(index) + words.length)
        .map((slot, position) => [slot, words[position]])
    e.preventDefault()
    const next = [...values]
    for (const [slot, word] of targets) next[slot] = word
    onDraftChange(next)
    focusInput(open.find((slot) => !next[slot]) ?? targets.at(-1)?.[0])
  }

  function handleKeyDown(e, index) {
    const open = openIndices()
    const pos = open.indexOf(index)

    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && open.every((slot) => values[slot].trim())) {
      e.preventDefault()
      handleSubmit()
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (pos < open.length - 1) {
        focusInput(open[pos + 1])
      } else {
        handleSubmit()
      }
    } else if (e.key === 'Backspace' && !values[index] && pos > 0) {
      e.preventDefault()
      focusInput(open[pos - 1])
    }
  }

  function handleSubmit(e) {
    e?.preventDefault()
    if (disabled) return
    const open = openIndices()
    if (open.some((i) => !values[i].trim())) return

    const guess = values.map((value, i) => (lockedWords[i] ? lockedWords[i] : value.trim()))
    const stillOpen = onSubmit(guess)

    if (stillOpen) {
      setShaking(true)
      clearTimeout(shakeTimeout.current)
      shakeTimeout.current = setTimeout(() => setShaking(false), 400)
    }
    if (stillOpen) requestAnimationFrame(() => inputRefs.current.find(Boolean)?.focus())
  }

  const canSubmit = !disabled && openIndices().every((i) => values[i].trim())

  return (
    <form onSubmit={handleSubmit} className="guess-form">
      <p className="sr-only" role="status">
        {attempts > 0 ? `Guess ${attempts}. ${lockedWords.filter(Boolean).length} of ${wordCount} words correct.` : ''}
      </p>
      <div className={`guess-fields ${shaking ? 'animate-shake' : ''}`}>
        {Array.from({ length: wordCount }, (_, i) =>
          lockedWords[i] ? (
            <div
              key={i}
              className="guess-correct animate-pop-in"
            >
              <span className="sr-only">Word {i + 1}, correct: </span>{lockedWords[i]}
            </div>
          ) : (
            <input
              key={i}
              ref={(el) => (inputRefs.current[i] = el)}
              type="text"
              value={values[i]}
              onChange={(e) => updateValue(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              onPaste={(e) => handlePaste(e, i)}
              aria-label={`Word ${i + 1}`}
              enterKeyHint={i === openIndices().at(-1) ? 'go' : 'next'}
              disabled={disabled}
              placeholder={`Word ${i + 1}`}
              autoComplete="off"
              className="guess-word"
            />
          ),
        )}
      </div>
      <button
        type="submit"
        disabled={!canSubmit}
        className="game-primary w-full"
      >
        Submit guess
      </button>
    </form>
  )
}

export default GuessInput
