import test from 'node:test'
import assert from 'node:assert/strict'
import { fillSpokenGuess, spokenWords } from '../src/lib/voiceGuess.js'

const initials = ['A', 'C', 'C', 'I', 'W']
const emptyDraft = ['', '', '', '', '']
const noLocks = [null, null, null, null, null]

test('a complete spoken draft preserves every recognised word for review', () => {
  assert.deepEqual(fillSpokenGuess('a children christmas in warsaw', initials, emptyDraft, noLocks), {
    draft: ['a', 'children', 'christmas', 'in', 'warsaw'],
    needsReview: false,
  })
  assert.deepEqual(spokenWords('  Child’s  '), ['Child’s'])
  assert.deepEqual(spokenWords('…'), [])
})

test('missing and extra words do not shift words with clear initials', () => {
  assert.deepEqual(fillSpokenGuess('a child’s christmas Wales', initials, emptyDraft, noLocks), {
    draft: ['a', 'child’s', 'christmas', '', 'Wales'],
    needsReview: true,
  })
  assert.deepEqual(fillSpokenGuess('a child’s christmas er in Wales', initials, emptyDraft, noLocks), {
    draft: ['a', 'child’s', 'christmas', 'in', 'Wales'],
    needsReview: true,
  })
})

test('full and partial dictation leave typed and locked words in place', () => {
  const values = ['', "child's", '', '', '']
  const lockedWords = ['A', null, 'Christmas', 'in', null]
  for (const transcript of ['a children christmas in Wales', 'Wales', 'in Wales']) {
    assert.deepEqual(fillSpokenGuess(transcript, initials, values, lockedWords).draft, [
      '', "child's", '', '', 'Wales',
    ])
  }
})
