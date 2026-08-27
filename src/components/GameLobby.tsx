import { useState } from 'react'
import { useGameStore, useIsHost } from '../store/gameStore'
import { startGame, getPlayers } from '../services/gameService'
import { LoadingSpinner } from './LoadingSpinner'
import type { AssignmentMethod } from '../types/game'

export function GameLobby() {
  const { game, players, myPlayerId, setGame, setPlayers, setLoading, setError, isLoading, error } = useGameStore()
  const isHost = useIsHost()

  // Restore assignment method the host chose in SetupHost
  const [method] = useState<AssignmentMethod>(
    () => (sessionStorage.getItem('assignmentMethod') as AssignmentMethod) || 'random'
  )
  const [hostOverrides, setHostOverrides] = useState<Record<string, number>>({})

  const refreshPlayers = async () => {
    if (!game) return
    const p = await getPlayers(game.id)
    setPlayers(p)
  }

  const handleStartGame = async () => {
    if (!game) return
    if (players.length < 2) {
      setError('Need at least 2 players to start.')
      return
    }
    setError(null)
    setLoading(true)

    try {
      await startGame(game.id, players, method, hostOverrides)
      const updated = await import('../services/gameService').then(m => m.getGame(game.id))
      if (updated) setGame(updated)
    } catch (e: any) {
      setError(e.message || 'Failed to start game.')
    } finally {
      setLoading(false)
    }
  }

  if (!game) return null

  return (
    <div className="min-h-screen bg-neutral-light p-4">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <p className="text-neutral-dark/50 text-sm font-medium">Game Code</p>
          <h1 className="text-5xl font-black text-primary tracking-widest">{game.code}</h1>
          <p className="text-neutral-dark/60 mt-1">
            {isHost ? 'Waiting for everyone to join' : 'Waiting for host to start'}
          </p>
        </div>

        {/* Player list */}
        <div className="bg-white rounded-2xl border border-neutral-light p-4 mb-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-neutral-dark">Players ({players.length})</h2>
            <button
              onClick={refreshPlayers}
              className="text-xs text-primary font-medium px-2 py-1 rounded-lg hover:bg-primary/5"
            >
              ↻ Refresh
            </button>
          </div>

          <div className="space-y-2">
            {players.map(p => (
              <div key={p.id} className="flex items-center gap-3 px-3 py-2.5 bg-neutral-light/50 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
                <span className="font-semibold text-neutral-dark">{p.name}</span>
                {myPlayerId === p.id && (
                  <span className="ml-auto text-xs text-primary font-medium bg-primary/10 px-2 py-0.5 rounded-full">
                    you
                  </span>
                )}
                {game.host_id === p.id && (
                  <span className="text-xs text-amber-600 font-medium">👑 host</span>
                )}
              </div>
            ))}

            {players.length === 0 && (
              <div className="text-center py-6 text-neutral-dark/40 text-sm">
                <LoadingSpinner size="sm" message="Waiting for players..." />
              </div>
            )}
          </div>
        </div>

        {/* Host-pick number assignment */}
        {isHost && method === 'host_pick' && players.length > 0 && (
          <div className="bg-white rounded-2xl border border-neutral-light p-4 mb-4 shadow-sm">
            <h2 className="font-bold text-neutral-dark mb-3">Assign numbers</h2>
            <div className="space-y-3">
              {players.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="flex-1 text-sm font-medium text-neutral-dark">{p.name}</span>
                  <input
                    type="number"
                    min={game.number_range_min}
                    max={game.number_range_max}
                    placeholder="?"
                    value={hostOverrides[p.id] ?? ''}
                    onChange={e => setHostOverrides(prev => ({
                      ...prev,
                      [p.id]: Number(e.target.value),
                    }))}
                    className="w-20 px-2 py-1.5 border-2 border-neutral-light rounded-lg text-center text-sm font-bold focus:outline-none focus:border-primary"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Game settings */}
        <div className="bg-white rounded-2xl border border-neutral-light p-4 mb-4 shadow-sm">
          <h2 className="font-bold text-neutral-dark mb-3">Game settings</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-dark/60">Number range</span>
              <span className="font-semibold text-neutral-dark">
                {game.number_range_min} – {game.number_range_max}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-dark/60">Assignment</span>
              <span className="font-semibold text-neutral-dark capitalize">{method.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-dark/60">Rounds</span>
              <span className="font-semibold text-neutral-dark">
                {game.preset_rounds ? `${game.preset_rounds} rounds` : 'Play until opt-out'}
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium mb-4">
            ⚠️ {error}
          </div>
        )}

        {/* Start button (host only) */}
        {isHost ? (
          <button
            onClick={handleStartGame}
            disabled={isLoading || players.length < 2}
            className="w-full py-4 bg-primary text-white font-bold rounded-xl text-lg hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed touch-target"
          >
            {isLoading
              ? 'Starting...'
              : players.length < 2
              ? `Need ${2 - players.length} more player${2 - players.length === 1 ? '' : 's'}`
              : `Start Game →`
            }
          </button>
        ) : (
          <div className="text-center py-4 bg-white rounded-xl border border-neutral-light shadow-sm">
            <LoadingSpinner size="sm" message="Waiting for host to start the game..." />
          </div>
        )}
      </div>
    </div>
  )
}
