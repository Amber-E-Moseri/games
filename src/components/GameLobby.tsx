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
    <div className="min-h-screen p-4" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      <style>{`@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-6" style={{ animation: 'slideUp 0.6s ease-out' }}>
          <p style={{ color: 'rgba(27,67,50,0.5)', fontSize: '14px', fontWeight: '500' }}>Game Code</p>
          <h1 style={{ fontSize: '48px', fontWeight: '900', color: '#059669', letterSpacing: '8px' }}>{game.code}</h1>
          <p style={{ color: 'rgba(27,67,50,0.6)', marginTop: '8px' }}>
            {isHost ? 'Waiting for everyone to join' : 'Waiting for host to start'}
          </p>
        </div>

        {/* Code share card (host only) */}
        {isHost && (
          <div style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', borderRadius: '16px', padding: '20px', textAlign: 'center', marginBottom: '16px', boxShadow: '0 8px 20px rgba(5,150,105,0.25)' }}>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600', marginBottom: '8px' }}>Ready to share</p>
            <p style={{ fontSize: '36px', fontWeight: '900', color: 'white', letterSpacing: '6px' }}>{game.code}</p>
            <button
              onClick={() => navigator.clipboard.writeText(game.code)}
              style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', fontSize: '12px', cursor: 'pointer', marginTop: '8px', padding: '6px 14px', borderRadius: '8px', fontWeight: '600' }}
            >
              📋 Tap to copy
            </button>
          </div>
        )}

        {/* Player list */}
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 style={{ fontWeight: '700', color: '#1b4332' }}>Players ({players.length})</h2>
            <button
              onClick={refreshPlayers}
              style={{ fontSize: '12px', color: '#059669', fontWeight: '600', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '8px' }}
            >
              ↻ Refresh
            </button>
          </div>

          <div className="space-y-2">
            {players.map(p => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: 'rgba(240,253,244,0.6)', borderRadius: '12px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', color: 'white', flexShrink: 0 }}>
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
                <span style={{ fontWeight: '600', color: '#1b4332', flex: 1 }}>{p.name}</span>
                {myPlayerId === p.id && (
                  <span style={{ fontSize: '11px', color: '#059669', fontWeight: '600', background: 'rgba(5,150,105,0.1)', padding: '2px 8px', borderRadius: '6px' }}>
                    you
                  </span>
                )}
                {game.host_id === p.id && (
                  <span style={{ fontSize: '11px', color: '#92400e' }}>👑 host</span>
                )}
              </div>
            ))}

            {players.length === 0 && (
              <div className="text-center py-6" style={{ color: 'rgba(27,67,50,0.4)', fontSize: '14px' }}>
                <LoadingSpinner size="sm" message="Waiting for players..." />
              </div>
            )}
          </div>
        </div>

        {/* Host-pick number assignment */}
        {isHost && method === 'host_pick' && players.length > 0 && (
          <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '12px' }}>Assign Numbers</h2>
            <div className="space-y-3">
              {players.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <span style={{ flex: 1, fontSize: '14px', fontWeight: '500', color: '#1b4332' }}>{p.name}</span>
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
                    style={{ width: '64px', padding: '8px 12px', border: '2px solid rgba(5,150,105,0.2)', borderRadius: '10px', textAlign: 'center', fontWeight: '700', color: '#059669', outline: 'none' }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Game settings */}
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '12px' }}>Game settings</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
            <div className="flex justify-between">
              <span style={{ color: 'rgba(27,67,50,0.6)' }}>Number range</span>
              <span style={{ fontWeight: '600', color: '#1b4332' }}>{game.number_range_min} – {game.number_range_max}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'rgba(27,67,50,0.6)' }}>Rounds</span>
              <span style={{ fontWeight: '600', color: '#1b4332' }}>{game.preset_rounds ? `${game.preset_rounds} rounds` : 'Play until opt-out'}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'rgba(27,67,50,0.6)' }}>Assignment</span>
              <span style={{ fontWeight: '600', color: '#1b4332' }} className="capitalize">{method.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(255,224,130,0.15)', color: '#b45309', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', fontWeight: '500', marginBottom: '16px' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Start button (host only) */}
        {isHost ? (
          <button
            onClick={handleStartGame}
            disabled={isLoading || players.length < 2}
            style={{ width: '100%', padding: '16px', background: isLoading || players.length < 2 ? 'rgba(5,150,105,0.5)' : 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '900', borderRadius: '14px', border: 'none', fontSize: '18px', cursor: isLoading || players.length < 2 ? 'not-allowed' : 'pointer', minHeight: '48px', boxShadow: '0 6px 16px rgba(5,150,105,0.25)' }}
          >
            {isLoading
              ? '⏳ Starting...'
              : players.length < 2
              ? `👥 Need ${2 - players.length} more player${2 - players.length === 1 ? '' : 's'}`
              : '🚀 Start Game →'
            }
          </button>
        ) : (
          <div style={{ textAlign: 'center', padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid #e8eef1' }}>
            <p style={{ fontSize: '14px', color: '#1b4332', fontWeight: '600' }}>⏳ Waiting for host to start...</p>
          </div>
        )}
      </div>
    </div>
  )
}
