function comparable(text) {
  return text.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
}

export function spokenWords(text) {
  return text.trim().split(/\s+/).filter(comparable)
}

// Use the public initials and the player's draft as anchors when a transcript
// drops or adds a word. Never consult the puzzle answer.
export function fillSpokenGuess(text, initials, values, lockedWords) {
  const words = spokenWords(text)
  const draft = [...values]
  const empty = values.flatMap((word, i) => !lockedWords[i] && !word.trim() ? [i] : [])
  if (words.length === empty.length || words.length === values.length) {
    empty.forEach((slot, i) => { draft[slot] = words[words.length === values.length ? slot : i] })
    return { draft, needsReview: false }
  }

  const slotCount = values.length
  const scores = Array.from({ length: slotCount + 1 }, () => new Int32Array(words.length + 1))
  const moves = Array.from({ length: slotCount }, () => [])
  const normalizedWords = words.map(comparable)
  const normalizedInitials = initials.map(comparable)

  for (let slot = slotCount - 1; slot >= 0; slot--) {
    const anchor = comparable(lockedWords[slot] || values[slot])
    for (let word = words.length - 1; word >= 0; word--) {
      const match = anchor && normalizedWords[word] === anchor ? 5
        : normalizedWords[word][0] === normalizedInitials[slot]?.[0] ? 3 : anchor ? -1 : 1
      const useWord = match + scores[slot + 1][word + 1]
      const skipSlot = scores[slot + 1][word]
      const skipWord = scores[slot][word + 1]
      scores[slot][word] = Math.max(useWord, skipSlot, skipWord)
      moves[slot][word] = useWord === scores[slot][word] ? 'use' : skipSlot >= skipWord ? 'slot' : 'word'
    }
  }

  let slot = 0
  let word = 0
  while (slot < slotCount && word < words.length) {
    const move = moves[slot][word]
    if (move === 'use' && !lockedWords[slot] && !values[slot].trim()) draft[slot] = words[word]
    if (move !== 'word') slot++
    if (move !== 'slot') word++
  }
  return { draft, needsReview: true }
}
