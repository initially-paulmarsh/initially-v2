import { useEffect, useRef, useState } from 'react'
import {
  fetchAllTimeLeaderboard,
  fetchFriendsLeaderboard,
  fetchLeaderboard,
  fetchMyRank,
  inviteLink,
  reportDisplayName,
} from '../lib/profile'
import { buildInviteText } from '../lib/share'
import DisplayNameForm from './DisplayNameForm'
import ShareActions from './ShareActions'

const VIEWS = {
  overall: { label: 'All time', description: 'Across every daily puzzle since launch' },
  weekly: { label: 'This week', description: 'Global standings · resets on Monday, UK time' },
  friends: { label: 'Friends', description: 'Your invite circle · resets on Monday, UK time' },
}

async function loadBoard(view, hasName) {
  if (view === 'overall') {
    const { data, error } = await fetchAllTimeLeaderboard()
    return { rows: data?.rows ?? [], myRank: data?.my_rank ?? null, error }
  }
  const request = view === 'friends' ? fetchFriendsLeaderboard() : fetchLeaderboard()
  const [board, rank] = await Promise.all([request, hasName ? fetchMyRank() : null])
  return { rows: board.data ?? [], myRank: rank?.data ?? null, error: board.error, rankError: rank?.error }
}

function LeaderboardPage({ session, profile, onProfileChanged, onSignIn, onClose }) {
  const [view, setView] = useState('overall')
  const [result, setResult] = useState(null)
  const [retry, setRetry] = useState(0)
  const dialog = useRef(null)
  const closeRef = useRef(onClose)
  const nativeDialog = typeof window.HTMLDialogElement?.prototype.showModal === 'function'
  const hasName = Boolean(profile?.display_name)
  const viewer = session?.user?.id
  const signedIn = Boolean(session)
  const canBrowse = signedIn && (view !== 'friends' || hasName)
  const current = result?.view === view && result.viewer === viewer && result.retry === retry ? result : null

  useEffect(() => { closeRef.current = onClose }, [onClose])

  useEffect(() => {
    const element = dialog.current
    if (!nativeDialog) {
      const previousFocus = document.activeElement
      element.focus()
      function dismiss(event) {
        if (event.key === 'Escape') closeRef.current()
      }
      document.addEventListener('keydown', dismiss)
      return () => {
        document.removeEventListener('keydown', dismiss)
        previousFocus?.focus()
      }
    }
    element.showModal()
    return () => {
      if (element.open) element.close()
    }
  }, [nativeDialog])

  useEffect(() => {
    if (!canBrowse) return
    let cancelled = false
    loadBoard(view, hasName)
      .then((response) => {
        if (!cancelled) setResult({ ...response, view, retry, viewer })
      })
      .catch((error) => {
        if (!cancelled) setResult({ error, view, retry, viewer })
      })
    return () => { cancelled = true }
  }, [canBrowse, view, hasName, retry, viewer])

  const leaders = current?.rows?.slice(0, 3) ?? []
  const showLeaders = view === 'overall' && leaders.length > 0

  return (
    <>
      {!nativeDialog && <div className="ranking-fallback-backdrop" aria-hidden="true" onClick={onClose} />}
      <dialog
        ref={dialog}
        open={nativeDialog ? undefined : true}
        tabIndex={nativeDialog ? undefined : -1}
        role="dialog"
        aria-modal="true"
        className={`ranking-dialog animate-fade-slide-in${nativeDialog ? '' : ' ranking-fallback'}`}
        aria-labelledby="leaderboard-title"
        onCancel={(event) => {
          event.preventDefault()
          onClose()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <div className="ranking-content">
          <header className="ranking-header">
            <div>
              <h2 id="leaderboard-title">Leaderboard</h2>
              <p>{VIEWS[view].description}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close leaderboard" className="ranking-close">✕</button>
          </header>

          {!signedIn ? (
            <div className="ranking-callout">
              <p>Sign in to see who leads all time and track your own rank.</p>
              <button type="button" onClick={onSignIn} className="ranking-action">Sign in</button>
            </div>
          ) : (
            <>
              <div className="ranking-switch" role="group" aria-label="Ranking period">
                {Object.entries(VIEWS).map(([key, { label }]) => (
                  <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}>
                    {label}
                  </button>
                ))}
              </div>

              {!hasName && (
                <div className="ranking-callout">
                  <p>Choose a display name to appear on the board and see your friends’ rankings.</p>
                  <DisplayNameForm onSaved={onProfileChanged} />
                </div>
              )}
              {canBrowse && !current && <p className="ranking-message" role="status">Loading rankings…</p>}
              {current?.error && (
                <div className="ranking-callout" role="status">
                  <p>Rankings are temporarily unavailable.</p>
                  <button className="ranking-action" type="button" onClick={() => setRetry((value) => value + 1)}>
                    Try again
                  </button>
                </div>
              )}
              {showLeaders && (
                <section className="ranking-leaders" aria-labelledby="leaders-title">
                  <h3 id="leaders-title">Leading players</h3>
                  <ol>
                    {leaders.map((row) => (
                      <li key={row.user_id} data-rank={row.rank}>
                        <span className="leader-place">#{row.rank}</span>
                        <strong>{row.display_name}{row.is_me ? ' (you)' : ''}</strong>
                        <span>{row.points} pts</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              {current && !current.error && hasName && (
                <MyRankCard myRank={current.myRank} rankError={current.rankError} overall={view === 'overall'} />
              )}
              {current?.rows && (
                <>
                  <BoardRows rows={current.rows} overall={view === 'overall'} />
                  <details className="ranking-rules">
                    <summary>How points work</summary>
                    <p>Fewer guesses earn more points. Your best solve per daily puzzle counts. Players with the same points share a rank.</p>
                  </details>
                </>
              )}
              {view === 'friends' && hasName && (
                <div className="border-line mt-5 border-t pt-4">
                  <p className="text-navy-soft mb-3 text-center text-base">
                    Invite friends to compete. Each friend who joins earns you a category unlock.
                  </p>
                  <ShareActions
                    getText={() => buildInviteText(inviteLink(profile.invite_code))}
                    whatsAppLabel="Invite on WhatsApp"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  )
}

function MyRankCard({ myRank, rankError, overall }) {
  return (
    <div className="ranking-personal">
      {myRank ? (
        <>
          <strong>Your rank · #{myRank.rank}</strong>
          <span>{myRank.total_players} players · {myRank.points} pts · {myRank.solved} solved</span>
        </>
      ) : (
        <p>{rankError ? 'Your rank is temporarily unavailable.' : overall
          ? 'Solve a puzzle while signed in to earn your first ranking points.'
          : 'Solve a puzzle this week to get a rank.'}</p>
      )}
    </div>
  )
}

function BoardRows({ rows, overall }) {
  if (!rows.length) {
    return <p className="ranking-message">{overall ? 'No players have scored yet.' : 'No scores to show this week.'}</p>
  }

  return (
    <ol className="ranking-list" aria-label={overall ? 'All-time top 50' : 'Weekly standings'}>
      {rows.map((row) => (
        <li key={row.user_id} data-me={row.is_me}>
          <span className="ranking-position">{row.rank ? `#${row.rank}` : '—'}</span>
          <span className="ranking-player">
            <strong>{row.display_name}{row.is_me ? ' (you)' : ''}</strong>
            <small>{row.solved} solved</small>
          </span>
          <strong className="ranking-points">{row.points} pts</strong>
          {!row.is_me && <ReportButton userId={row.user_id} name={row.display_name} />}
        </li>
      ))}
    </ol>
  )
}

// Keep the existing moderation flow for player-chosen names.
function ReportButton({ userId, name }) {
  const [state, setState] = useState('idle')

  async function handleClick() {
    if (state === 'idle') {
      setState('confirm')
      return
    }
    setState('sending')
    try {
      const { error } = await reportDisplayName(userId)
      setState(error ? 'failed' : 'sent')
    } catch {
      setState('failed')
    }
  }

  const labels = {
    idle: '⚑', confirm: 'Report?', sending: 'Sending…', sent: 'Reported', failed: 'Retry report',
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={state === 'sending' || state === 'sent'}
      aria-label={state === 'idle' ? `Report the name ${name}` : undefined}
      className="ranking-report"
    >
      {labels[state]}
    </button>
  )
}

export default LeaderboardPage
