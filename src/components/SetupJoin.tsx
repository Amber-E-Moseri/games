import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { joinGame, getPlayers } from '../services/gameService'

export function SetupJoin() {
  const { setGame, setPlayers, setMyPlayerId, setError, setLoading, error, isLoading } = useGameStore()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')

  const handleJoin = async () => {
    if (!code.trim()) {
      setError('Enter the game code.')
      return
    }
    if (!name.trim()) {
      setError('Enter your name.')
      return
    }
    setError(null)
    setLoading(true)

    try {
      const { game, player } = await joinGame(code.trim().toUpperCase(), name.trim())
      const players = await getPlayers(game.id)
      setGame(game)
      setPlayers(players)
      setMyPlayerId(player.id)
    } catch (e: any) {
      setError(e.message || 'Failed to join game.')
    } finally {
      setLoading(false)
    }
  }

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-primary mb-2">🎯 Number Game</h1>
          <p className="text-neutral-dark/60">Join a game with your code</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-neutral-light p-6 space-y-5">
          {/* Game code */}
          <div>
            <label className="block text-sm font-semibold text-neutral-dark mb-1.5">
              Game code
            </label>
            <input
              type="text"
              value={code}
              onChange={handleCodeChange}
              placeholder="e.g. A7B2KP"
              maxLength={6}
              autoCapitalize="characters"
              className="w-full px-4 py-4 border-2 border-neutral-light rounded-xl text-neutral-dark font-black text-2xl text-center tracking-widest focus:outline-none focus:border-primary transition-colors uppercase"
            />
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-neutral-dark mb-1.5">
              Your name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Jamie"
              maxLength={20}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
              className="w-full px-4 py-3 border-2 border-neutral-light rounded-xl text-neutral-dark font-medium focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {error && (
            <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium">
              ⚠️ {error}
            </div>
          )}

          <button
            onClick={handleJoin}
            disabled={isLoading || !code || !name}
            className="w-full py-4 bg-primary text-white font-bold rounded-xl text-lg hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed touch-target"
          >
            {isLoading ? 'Joining...' : 'Join Game →'}
          </button>
        </div>

        <p className="text-center text-sm text-neutral-dark/40 mt-4">
          Want to host instead?{' '}
          <button
            onClick={() => { window.location.hash = '#host' }}
            className="text-primary font-semibold underline"
          >
            Create a game
          </button>
        </p>
      </div>
    </div>
  )
}
