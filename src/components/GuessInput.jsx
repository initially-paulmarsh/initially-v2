import { useEffect, useRef, useState } from 'react'
import { useSpeechInput } from '../lib/useSpeechInput'
import { fillSpokenGuess, spokenWords } from '../lib/voiceGuess'

function MicrophoneIcon({ recording = false }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {recording
        ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
        : <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3" /></>}
    </svg>
  )
}

// lockedWords: array (length wordCount) of the correct word once that
// position has been solved, or null while still open. Solved positions
// render as static locked cells; only open positions are editable, and only
// those clear after each submit — the grid persists and improves in place
// rather than stacking a new row per attempt.
function GuessInput({ initials, wordCount, lockedWords, values, onDraftChange, onSubmit, disabled, voiceEnabled, attempts }) {
  const [shaking, setShaking] = useState(false)
  const [selectedWord, setSelectedWord] = useState(null)
  const inputRefs = useRef([])
  const shakeTimeout = useRef(null)
  const usedVoice = useRef(false)
  const voice = useSpeechInput(voiceEnabled && !disabled)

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

  function blurFocusedInput() {
    inputRefs.current.find((input) => input === document.activeElement)?.blur()
  }

  function selectWord(index) {
    const target = voice.capture?.target
    if (typeof target === 'number' && target !== index) voice.cancel()
    setSelectedWord(index)
  }

  function updateValue(index, value) {
    voice.cancel()
    voice.setMessage('')
    const next = [...values]
    next[index] = value
    onDraftChange(next)
  }

  function handlePaste(e, index) {
    const words = e.clipboardData.getData('text').trim().split(/\s+/)
    if (words.length < 2) return
    voice.cancel()
    voice.setMessage('')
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
    if (disabled || voice.capture) return
    const open = openIndices()
    if (open.some((i) => !values[i].trim())) return

    const guess = values.map((value, i) => (lockedWords[i] ? lockedWords[i] : value.trim()))
    const shouldFocusInput = !usedVoice.current
    usedVoice.current = false
    voice.setMessage('')
    setSelectedWord(null)
    const stillOpen = onSubmit(guess)

    if (stillOpen) {
      setShaking(true)
      clearTimeout(shakeTimeout.current)
      shakeTimeout.current = setTimeout(() => setShaking(false), 400)
    }
    if (stillOpen && shouldFocusInput) requestAnimationFrame(() => inputRefs.current.find(Boolean)?.focus())
  }

  function speakGuess() {
    blurFocusedInput()
    voice.start('guess', (transcript) => {
      const words = spokenWords(transcript)
      if (!words.length) return 'No words were recognised. Try again or keep typing.'
      usedVoice.current = true
      const replaceDraft = words.length === wordCount || !hasEmptyWord
      const current = replaceDraft ? values.map(() => '') : values
      const { draft, needsReview } = fillSpokenGuess(transcript, initials, current, lockedWords)
      const next = replaceDraft ? draft.map((word, i) => word || values[i]) : draft
      onDraftChange(next)
      if (next.some((word, i) => !lockedWords[i] && !word.trim())) {
        return 'Check the transcript and fill any gaps before submitting.'
      }
      return needsReview
        ? 'The transcript had a different number of words. Check each box before submitting.'
        : 'Check your guess. Tap any word to fix it before submitting.'
    })
  }

  function speakWord(index) {
    blurFocusedInput()
    setSelectedWord(index)
    voice.start(index, (transcript) => {
      const words = spokenWords(transcript)
      if (words.length !== 1) return 'Say just the selected word, or edit it by typing.'
      usedVoice.current = true
      updateValue(index, words[0])
      const empty = open.filter((slot) => slot !== index && !values[slot].trim())
      const next = empty.find((slot) => slot > index) ?? empty[0]
      if (next !== undefined) {
        setSelectedWord(next)
        return `Word ${index + 1} updated. Word ${next + 1} selected.`
      }
      return `Word ${index + 1} updated. Check your guess before submitting.`
    })
  }

  const open = openIndices()
  const hasEmptyWord = open.some((i) => !values[i].trim())
  const canSubmit = !disabled && !voice.capture && !hasEmptyWord
  const canSpeakWholeGuess = open.length === wordCount
  const voiceWord = open.includes(selectedWord) ? selectedWord : open[0]
  const recording = Boolean(voice.capture)
  const phase = voice.capture?.phase
  const micLabel = canSpeakWholeGuess || voiceWord === undefined ? 'Speak guess' : `Speak word ${voiceWord + 1}`
  const voiceStatus = phase === 'starting' ? 'Starting microphone…'
    : phase === 'listening' ? (voice.capture.target === 'guess' ? 'Listening for your guess…' : `Listening for word ${voice.capture.target + 1}…`)
    : phase === 'finishing' ? 'Finishing transcription…' : voice.message

  function handleMicrophone() {
    if (recording) voice.stop()
    else if (canSpeakWholeGuess) speakGuess()
    else if (voiceWord !== undefined) speakWord(voiceWord)
  }

  return (
    <form onSubmit={handleSubmit} className="guess-form">
      <p className="sr-only" role="status">
        {attempts > 0 ? `Guess ${attempts}. ${lockedWords.filter(Boolean).length} of ${wordCount} words correct.` : ''}
      </p>
      <div className={`guess-fields ${shaking ? 'animate-shake' : ''}`} role="group" aria-label="Guess words">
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
              onFocus={() => selectWord(i)}
              onClick={() => selectWord(i)}
              onChange={(e) => updateValue(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              onPaste={(e) => handlePaste(e, i)}
              aria-label={`Word ${i + 1}`}
              enterKeyHint={i === open.at(-1) ? 'go' : 'next'}
              disabled={disabled}
              placeholder={`Word ${i + 1}`}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="guess-word"
              data-selected={voice.supported && !canSpeakWholeGuess && i === voiceWord}
            />
          ),
        )}
      </div>
      <div className="guess-actions">
        <div className="guess-action-buttons">
          <button type="submit" disabled={!canSubmit} className="game-primary guess-submit">Submit guess</button>
          {voice.supported && (
            <button type="button" className="game-primary guess-mic" onClick={handleMicrophone}
              aria-label={recording ? 'Stop recording' : micLabel}
              disabled={!voiceEnabled || disabled || phase === 'finishing' || open.length === 0}
              data-recording={recording}>
              <MicrophoneIcon recording={recording} />
            </button>
          )}
        </div>
        {voice.supported && (
          <>
            <p className="guess-voice-status" role="status">{voiceStatus}</p>
            {voice.capture?.preview && <p className="guess-transcript">{voice.capture.preview}</p>}
            {recording && <button type="button" className="game-text-button guess-cancel" onClick={voice.cancel}>Cancel</button>}
          </>
        )}
      </div>
    </form>
  )
}

export default GuessInput
