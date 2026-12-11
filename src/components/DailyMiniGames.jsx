import { useEffect, useRef, useState } from 'react'
import {
  gridTotal,
  isTargetGridSolved,
  makeInitialsTrail,
  MINI_GAME_TITLES,
  makeTargetGrid,
  neighboringTiles,
  restoreMiniGameProgress,
  saveMiniGameProgress,
} from '../lib/dailyMiniGames'
import { recordMiniGameCompletions, recoverMiniGameCompletions } from '../lib/miniGameStats'

const GAME_OPTIONS = [
  { id: 'trail', title: MINI_GAME_TITLES.trail, description: 'Trace three answers, one letter at a time.', tiles: ['T', 'R', 'A', 'I'] },
  { id: 'grid', title: MINI_GAME_TITLES.grid, description: 'Pick four numbers that hit the target.', tiles: ['4', '7', '2', '9'] },
]
const BOARD_SIZE = 4

function DailyMiniGames({ date }) {
  const [progress, setProgress] = useState(() => restoreMiniGameProgress(date))
  const [trail] = useState(() => makeInitialsTrail(date))
  const [grid] = useState(() => makeTargetGrid(date))
  const [selectedGame, setSelectedGame] = useState(null)
  const gamePanel = useRef(null)
  const panelTitle = useRef(null)
  const gameButtons = useRef({})
  const active = GAME_OPTIONS.find(({ id }) => id === selectedGame)
  const trailDone = progress.solvedClues === trail.clues.length
  const gridDone = isTargetGridSolved(grid, progress.selection)

  useEffect(() => {
    recoverMiniGameCompletions(date)
  }, [date])

  useEffect(() => {
    saveMiniGameProgress(date, progress)
    recordMiniGameCompletions(date, { trail: trailDone, grid: gridDone })
  }, [date, progress, trailDone, gridDone])

  useEffect(() => {
    if (!selectedGame) return
    panelTitle.current?.focus({ preventScroll: true })
    gamePanel.current?.scrollIntoView({ block: 'start' })
  }, [selectedGame])

  function updateProgress(update) {
    setProgress((previous) => ({ ...previous, ...update }))
  }

  function closeGame() {
    setSelectedGame(null)
    const button = gameButtons.current[selectedGame]
    button?.focus({ preventScroll: true })
    button?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <section className="daily-extras" aria-labelledby="mini-games-heading">
      <h2 id="mini-games-heading" className="daily-extras-heading">Play a little more</h2>
      <div className="mini-game-options">
        {GAME_OPTIONS.map(({ id, title, description, tiles }) => {
          const complete = id === 'trail' ? trailDone : gridDone
          return (
            <button
              key={id}
              ref={(element) => { gameButtons.current[id] = element }}
              type="button"
              className={`mini-game-option mini-game-theme--${id}`}
              aria-expanded={selectedGame === id}
              aria-controls={selectedGame === id ? 'mini-game-panel' : undefined}
              onClick={() => selectedGame === id ? closeGame() : setSelectedGame(id)}
            >
              <span className="mini-game-option-tiles" aria-hidden="true">
                {tiles.map((tile) => <span key={tile}>{tile}</span>)}
              </span>
              <span className="mini-game-option-copy">
                <strong>{title}</strong>
                <span>{description}</span>
                {complete && <span className="mini-game-completed">✓ Completed today</span>}
              </span>
            </button>
          )
        })}
      </div>
      {active && (
        <div id="mini-game-panel" ref={gamePanel} className={`mini-game-panel mini-game-theme--${active.id}`} role="region" aria-labelledby="mini-game-title" key={active.id}>
          <div className="mini-game-panel-header">
            <h3 id="mini-game-title" ref={panelTitle} tabIndex={-1}>{active.title}</h3>
            <button type="button" className="game-text-button" onClick={closeGame}>Close game</button>
          </div>
          {active.id === 'trail'
            ? <InitialsTrail puzzle={trail} progress={progress} onChange={updateProgress} />
            : <TargetGrid puzzle={grid} selection={progress.selection} onChange={updateProgress} />}
        </div>
      )}
    </section>
  )
}

function InitialsTrail({ puzzle, progress, onChange }) {
  const [notice, setNotice] = useState('')
  const { solvedClues, path } = progress
  const clue = puzzle.clues[solvedClues]
  const word = path.map((index) => puzzle.letters[index]).join('')

  function setPath(next) {
    onChange({ path: next })
    setNotice('')
  }

  function chooseLetter(index) {
    if (index === path.at(-1)) {
      setPath(path.slice(0, -1))
    } else if (path.includes(index)) {
      setNotice('You’ve already used that tile in this word.')
    } else if (path.length >= clue.answer.length) {
      setNotice('Check your word or undo a letter first.')
    } else if (path.length && !neighboringTiles(path.at(-1), index)) {
      setNotice('Choose a tile directly above, below, left or right of your last letter.')
    } else {
      setPath([...path, index])
    }
  }

  function checkWord() {
    if (word !== clue.answer) {
      setNotice('That word doesn’t match this clue. Undo a letter or clear the trail.')
      return
    }

    onChange({ solvedClues: solvedClues + 1, path: [] })
    setNotice(solvedClues + 1 === puzzle.clues.length ? 'All three words solved.' : 'Correct. On to the next clue.')
  }

  return (
    <>
      {clue ? (
        <>
          <p className="mini-game-instructions">Tap neighbouring letters to spell each answer. A tile can only be used once per word.</p>
          <div className="mini-game-clue">
            <p className="mini-game-meta">{puzzle.theme} · Word {solvedClues + 1} of {puzzle.clues.length}</p>
            <p>{clue.prompt}</p>
            <p className="mini-game-meta">Starts with {clue.answer[0]} · {clue.answer.length} letters</p>
          </div>
          <div className="mini-game-grid" role="group" aria-label="Letter tiles">
            {puzzle.letters.map((letter, index) => {
              const step = path.indexOf(index)
              return (
                <button
                  key={index}
                  type="button"
                  aria-pressed={step >= 0}
                  aria-label={`${letter}, row ${Math.floor(index / BOARD_SIZE) + 1}, column ${index % BOARD_SIZE + 1}`}
                  className="mini-game-cell"
                  onClick={() => chooseLetter(index)}
                >
                  {letter}
                  {step >= 0 && <span className="mini-game-cell-step" aria-hidden="true">{step + 1}</span>}
                </button>
              )
            })}
          </div>
          <p className="mini-game-trail-word" aria-live="polite" aria-label={word ? `Selected letters: ${word.split('').join(', ')}` : 'No letters selected'}>
            {word || 'Tap a letter to start'}
          </p>
          <div className="mini-game-actions">
            <button type="button" className="game-secondary" disabled={!path.length} onClick={() => setPath(path.slice(0, -1))}>Undo</button>
            <button type="button" className="game-secondary" disabled={!path.length} onClick={() => setPath([])}>Clear</button>
            <button type="button" className="game-primary" disabled={path.length !== clue.answer.length} onClick={checkWord}>Check word</button>
          </div>
        </>
      ) : (
        <div className="mini-game-success">
          <strong>All three words solved</strong>
          <p>{puzzle.clues.map(({ answer }) => answer).join(' · ')}</p>
        </div>
      )}
      <p className="mini-game-notice" role="status">{notice}</p>
    </>
  )
}

function TargetGrid({ puzzle, selection, onChange }) {
  const [notice, setNotice] = useState('')
  const total = gridTotal(puzzle.numbers, selection)
  const selectedCount = selection.filter((column) => column !== null).length
  const solved = isTargetGridSolved(puzzle, selection)

  function chooseNumber(index) {
    const row = Math.floor(index / BOARD_SIZE)
    const column = index % BOARD_SIZE
    if (selection[row] !== column && selection.includes(column)) {
      setNotice(`Column ${column + 1} is already in use. Tap its selected tile to clear it first.`)
      return
    }

    const next = [...selection]
    next[row] = next[row] === column ? null : column
    const filled = next.every((value) => value !== null)
    setNotice(filled
      ? isTargetGridSolved(puzzle, next) ? 'Target reached.' : 'Four numbers selected. Clear a pick to try a different combination.'
      : '')
    onChange({ selection: next })
  }

  return (
    <>
      <p className="mini-game-instructions">Pick one number from each row and column. Make all four add up to the target.</p>
      <dl className="mini-game-totals">
        <div><dt>Target</dt><dd>{puzzle.target}</dd></div>
        <div><dt>Your total</dt><dd aria-live="polite">{total}</dd></div>
        <div><dt>Tiles picked</dt><dd>{selectedCount}/{BOARD_SIZE}</dd></div>
      </dl>
      <div className="mini-game-grid mini-game-grid--numbers" role="group" aria-label="Number tiles">
        {puzzle.numbers.map((number, index) => {
          const row = Math.floor(index / BOARD_SIZE)
          const column = index % BOARD_SIZE
          return (
            <button
              key={index}
              type="button"
              aria-pressed={selection[row] === column}
              aria-label={`${number}, row ${row + 1}, column ${column + 1}`}
              className="mini-game-cell"
              disabled={solved}
              onClick={() => chooseNumber(index)}
            >
              {number}
            </button>
          )
        })}
      </div>
      {solved ? (
        <p className="mini-game-success"><strong>Target reached!</strong> You picked one tile in every row and column.</p>
      ) : (
        <div className="mini-game-actions">
          <button type="button" className="game-secondary" disabled={!selectedCount} onClick={() => {
            onChange({ selection: [null, null, null, null] })
            setNotice('')
          }}>Clear picks</button>
        </div>
      )}
      <p className="mini-game-notice" role="status">{notice}</p>
    </>
  )
}

export default DailyMiniGames
