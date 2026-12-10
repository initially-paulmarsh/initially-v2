import { MAX_GUESSES } from '../lib/hints'
import { CATEGORY_LABEL } from '../lib/categoryTheme'

function PuzzleGrid({ puzzle, attempts, status }) {
  const initials = puzzle.initials.split(' ')
  const remaining = MAX_GUESSES - attempts

  return (
    <div className="puzzle-prompt">
      <h2>{puzzle.category === 'proverb' ? 'Guess the proverb' : `Guess the ${CATEGORY_LABEL[puzzle.category].toLowerCase()} title`}</h2>
      <div className="puzzle-letters" role="img" aria-label={`Initials: ${initials.join(', ')}`}>
        {initials.map((letter, index) => <span aria-hidden="true" key={index}>{letter}</span>)}
      </div>
      {status === 'playing' && (
        <p>{remaining} guess{remaining === 1 ? '' : 'es'} left</p>
      )}
    </div>
  )
}

export default PuzzleGrid
