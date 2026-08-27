import { useEffect, useState } from 'react'
import { useGameStore } from './store/gameStore'
import { getGame, getPlayers } from './services/gameService'
import { useGameSync, loadSavedSession, clearSession } from './hooks/useGameSync'

import { SetupHost } from './components/SetupHost'
import { SetupJoin } from './components/SetupJoin'
import { GameLobby } from './components/GameLobby'
import { GameScreen } from './components/GameScreen'
import { GameEndScreen } from './components/GameEndScreen'
import { LoadingSpinner } from './components/LoadingSpinner'

function App() {
  const { game, setGame, setPlayers, setMyPlayerId } = useGameStore()
  const [initializing, setInitializing] = useState(false)

  useGameSync(game?.id)

  // On mount: check sessionStorage (tab-scoped) for an active session
  useEffect(() => {
    const init = async () => {
      try {
        const { gameId, playerId } = await loadSavedSession()

        if (gameId && playerId) {
          const existingGame = await getGame(gameId)
          if (existingGame && existingGame.status !== 'finished') {
            const players = await getPlayers(gameId)
            setGame(existingGame)
            setPlayers(players)
            setMyPlayerId(playerId)
          }
        }
      } catch {
        // Session stale or error — stay on home
      } finally {
        setInitializing(false)
      }
    }
    init()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-light">
        <LoadingSpinner size="lg" message="Loading..." />
      </div>
    )
  }

  if (!game) return null

  switch (game.status) {
    case 'setup':
    case 'lobby':
      return <GameLobby />
    case 'in_progress':
      return <GameScreen />
    case 'finished':
      return <GameEndScreen />
  }
}

export default function AppWrapper() {
  const game = useGameStore(s => s.game)
  const reset = useGameStore(s => s.reset)
  const [view, setView] = useState<'home' | 'host' | 'join'>(() => {
    return window.location.hash === '#join' ? 'join' : 'home'
  })

  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash === '#join') setView('join')
      else if (window.location.hash === '#host') setView('host')
    }
    window.addEventListener('hashchange', handleHash)
    return () => window.removeEventListener('hashchange', handleHash)
  }, [])

  // When shared join link is opened while a finished game is in the store,
  // clear the stale state so the player can join a new game
  useEffect(() => {
    if (game?.status === 'finished' && view === 'join') {
      clearSession()
      reset()
    }
  }, [game?.status, view]) // eslint-disable-line react-hooks/exhaustive-deps

  // If we have an active game, let App handle it
  if (game) return <App />

  if (view === 'host') return <SetupHost />
  if (view === 'join') return <SetupJoin />

  // Landing page
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      <style>{`
        @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
      <div className="w-full max-w-sm text-center" style={{ animation: 'slideUp 0.6s ease-out' }}>
        <div className="mb-12">
          <p style={{ fontSize: '64px', marginBottom: '16px', display: 'block', animation: 'bounce 2s infinite' }}>🎯</p>
          <h1 style={{ fontSize: '40px', fontWeight: '900', color: '#059669', marginBottom: '8px' }}>Number Game</h1>
          <p style={{ color: 'rgba(27,67,50,0.7)', marginTop: '12px', fontSize: '18px', lineHeight: '1.5' }}>
            Guess your secret number<br/>before anyone else!
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <button
            onClick={() => {
              window.location.hash = '#host'
              setView('host')
            }}
            style={{ width: '100%', padding: '18px', background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '900', fontSize: '20px', borderRadius: '16px', border: 'none', cursor: 'pointer', boxShadow: '0 10px 25px rgba(5,150,105,0.3)', minHeight: '52px' }}
          >
            🏠 Host a Game
          </button>
          <button
            onClick={() => {
              window.location.hash = '#join'
              setView('join')
            }}
            style={{ width: '100%', padding: '18px', background: 'white', color: '#059669', fontWeight: '900', fontSize: '20px', borderRadius: '16px', border: '2px solid #059669', cursor: 'pointer', boxShadow: '0 8px 20px rgba(5,150,105,0.15)', minHeight: '52px' }}
          >
            🎮 Join a Game
          </button>
        </div>

        <p style={{ marginTop: '40px', color: 'rgba(27,67,50,0.4)', fontSize: '14px', fontWeight: '500' }}>
          Perfect for family game nights 🎉
        </p>
      </div>
    </div>
  )
}
