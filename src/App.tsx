import { useEffect, useState } from 'react'
import { useGameStore } from './store/gameStore'
import { getGame, getPlayers } from './services/gameService'
import { useGameSync, loadSavedSession } from './hooks/useGameSync'

import { SetupHost } from './components/SetupHost'
import { SetupJoin } from './components/SetupJoin'
import { GameLobby } from './components/GameLobby'
import { GameScreen } from './components/GameScreen'
import { GameEndScreen } from './components/GameEndScreen'
import { LoadingSpinner } from './components/LoadingSpinner'

type View = 'home' | 'join' | 'game'

function App() {
  const { game, setGame, setPlayers, setMyPlayerId } = useGameStore()
  const [view, setView] = useState<View>('home')
  const [initializing, setInitializing] = useState(true)

  useGameSync(game?.id)

  // On mount: check sessionStorage (tab-scoped) for an active session
  useEffect(() => {
    const init = async () => {
      const { gameId, playerId } = await loadSavedSession()

      if (gameId && playerId) {
        try {
          const existingGame = await getGame(gameId)
          if (existingGame && existingGame.status !== 'finished') {
            const players = await getPlayers(gameId)
            setGame(existingGame)
            setPlayers(players)
            setMyPlayerId(playerId)
            setView('game')
          }
        } catch {
          // Session stale — stay on home
        }
      }

      setInitializing(false)
    }
    init()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for hash changes for join link
  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash === '#join') setView('join')
    }
    window.addEventListener('hashchange', handleHash)
    handleHash()
    return () => window.removeEventListener('hashchange', handleHash)
  }, [])

  // Route based on game status
  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-light">
        <LoadingSpinner size="lg" message="Loading..." />
      </div>
    )
  }

  if (game) {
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

  // Home / landing screens
  if (view === 'join') {
    return <SetupJoin />
  }

  // Default: home (host or join choice)
  return (
    <div className="min-h-screen bg-neutral-light flex items-center justify-center p-4">
      <div className="w-full max-w-sm text-center">
        <div className="mb-10">
          <h1 className="text-5xl font-black text-primary mb-3">🎯</h1>
          <h1 className="text-4xl font-black text-primary">Number Game</h1>
          <p className="text-neutral-dark/60 mt-2 text-lg">
            Guess your secret number before anyone else!
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => setView('home')}
            className="w-full py-5 bg-primary text-white font-black text-xl rounded-2xl hover:bg-primary-dark active:scale-95 transition-all shadow-lg touch-target"
          >
            🏠 Host a Game
          </button>
          <button
            onClick={() => {
              setView('join')
              window.location.hash = '#join'
            }}
            className="w-full py-5 bg-white text-primary font-black text-xl rounded-2xl border-2 border-primary hover:bg-primary/5 active:scale-95 transition-all shadow-sm touch-target"
          >
            🎮 Join a Game
          </button>
        </div>

        <p className="mt-8 text-neutral-dark/40 text-sm">
          Play with family over Zoom or in person 🎉
        </p>
      </div>
    </div>
  )
}

export default function AppWrapper() {
  const game = useGameStore(s => s.game)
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

  // If we have an active game, let App handle it
  if (game) return <App />

  if (view === 'host') return <SetupHost />
  if (view === 'join') return <SetupJoin />

  // Landing page
  return (
    <div className="min-h-screen bg-neutral-light flex items-center justify-center p-4">
      <div className="w-full max-w-sm text-center">
        <div className="mb-10">
          <p className="text-6xl mb-4">🎯</p>
          <h1 className="text-4xl font-black text-primary">Number Game</h1>
          <p className="text-neutral-dark/60 mt-2 text-lg">
            Guess your secret number before anyone else!
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => {
              window.location.hash = '#host'
              setView('host')
            }}
            className="w-full py-5 bg-primary text-white font-black text-xl rounded-2xl hover:bg-primary-dark active:scale-95 transition-all shadow-lg touch-target"
          >
            🏠 Host a Game
          </button>
          <button
            onClick={() => {
              window.location.hash = '#join'
              setView('join')
            }}
            className="w-full py-5 bg-white text-primary font-black text-xl rounded-2xl border-2 border-primary hover:bg-primary/5 active:scale-95 transition-all shadow-sm touch-target"
          >
            🎮 Join a Game
          </button>
        </div>

        <p className="mt-8 text-neutral-dark/40 text-sm">
          Play with family over Zoom or in person 🎉
        </p>
      </div>
    </div>
  )
}
