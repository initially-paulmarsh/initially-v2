import { useEffect, useRef, useState } from 'react'

const MAX_LISTEN_MS = 15_000
const START_MS = 5_000
const FINISH_MS = 5_000

function errorMessage(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Voice input is blocked. Allow microphone access or keep typing.'
    case 'audio-capture':
      return 'No microphone is available. You can keep typing.'
    case 'no-speech':
      return 'No speech detected. Try again or keep typing.'
    case 'network':
      return 'Voice input lost its connection. Try again or keep typing.'
    case 'start-timeout':
      return 'The microphone did not start. Try again or keep typing.'
    default:
      return 'Voice input is unavailable right now. You can keep typing.'
  }
}

export function useSpeechInput(enabled) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  const sessionRef = useRef(null)
  const [capture, setCapture] = useState(null)
  const [message, setMessage] = useState('')

  function release(session, abort) {
    sessionRef.current = null
    clearTimeout(session.timer)
    if (abort) session.recognition.abort()
  }

  function cancel() {
    const session = sessionRef.current
    if (!session) return
    release(session, true)
    setCapture(null)
  }

  useEffect(() => {
    function stopIfHidden() {
      if (document.hidden) cancel()
    }
    document.addEventListener('visibilitychange', stopIfHidden)
    window.addEventListener('pagehide', cancel)
    return () => {
      document.removeEventListener('visibilitychange', stopIfHidden)
      window.removeEventListener('pagehide', cancel)
      const session = sessionRef.current
      if (session) release(session, true)
    }
  }, [])

  useEffect(() => {
    if (!enabled) cancel()
  }, [enabled])

  function finish(session, abort = false) {
    release(session, abort)
    setCapture(null)
    const result = session.finalText || (!session.error && session.preview)
    setMessage(result ? session.onResult(result) : errorMessage(session.error || 'no-speech'))
  }

  function stop() {
    const session = sessionRef.current
    if (!session || session.finishing) return
    session.finishing = true
    setCapture((current) => ({ ...current, phase: 'finishing' }))
    clearTimeout(session.timer)
    session.timer = setTimeout(() => {
      if (sessionRef.current !== session) return
      finish(session, true)
    }, FINISH_MS)
    try {
      session.recognition.stop()
    } catch {
      session.error = 'aborted'
      finish(session, true)
    }
  }

  function start(target, onResult) {
    if (!Recognition || !enabled || sessionRef.current) return
    setMessage('')
    try {
      const recognition = new Recognition()
      const session = { recognition, onResult, finalText: '', preview: '' }
      sessionRef.current = session
      recognition.lang = navigator.language.startsWith('en') ? navigator.language : 'en-GB'
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      const startListeningTimer = () => {
        if (session.listening || session.finishing) return
        session.listening = true
        clearTimeout(session.timer)
        session.timer = setTimeout(stop, MAX_LISTEN_MS)
      }
      recognition.onstart = () => {
        if (sessionRef.current !== session || session.finishing) return
        startListeningTimer()
        setCapture({ target, phase: 'listening', preview: '' })
      }
      recognition.onresult = ({ results }) => {
        if (sessionRef.current !== session) return
        startListeningTimer()
        const parts = Array.from(results, (result) => result[0].transcript.trim())
        session.finalText = parts.filter((_, i) => results[i].isFinal).join(' ')
        session.preview = parts.join(' ')
        setCapture({ target, phase: session.finishing ? 'finishing' : 'listening', preview: session.preview })
      }
      recognition.onerror = ({ error }) => {
        if (sessionRef.current !== session) return
        session.error = error
        finish(session)
      }
      recognition.onend = () => {
        if (sessionRef.current === session) finish(session)
      }

      setCapture({ target, phase: 'starting', preview: '' })
      session.timer = setTimeout(() => {
        if (sessionRef.current !== session) return
        session.error = 'start-timeout'
        finish(session, true)
      }, START_MS)
      recognition.start()
    } catch (error) {
      if (sessionRef.current) release(sessionRef.current, false)
      setCapture(null)
      setMessage(errorMessage(error.name === 'NotAllowedError' ? 'not-allowed' : ''))
    }
  }

  return { supported: Boolean(Recognition), capture, message, setMessage, start, stop, cancel }
}
