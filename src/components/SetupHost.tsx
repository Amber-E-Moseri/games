import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { createGame, getPlayers, startGame, setGameHost } from '../services/gameService'
import type { AssignmentMethod } from '../types/game'

export function SetupHost() {
  const { game, players, setGame, setPlayers, setMyPlayerId, setLoading, setError, error, isLoading } = useGameStore()
  const [rangeMin, setRangeMin] = useState(1)
  const [rangeMax, setRangeMax] = useState(100)
  const [presetRounds, setPresetRounds] = useState<string>('')
  const [method, setMethod] = useState<AssignmentMethod>('random')
  const [hostOverrides, setHostOverrides] = useState<Record<string, number>>({})
  const [hostName, setHostName] = useState('')
  const [step, setStep] = useState<'form' | 'waiting'>('form')

  // Keep players in sync
  const refreshPlayers = async () => {
    if (!game) return
    const p = await getPlayers(game.id)
    setPlayers(p)
  }

  const handleCreateGame = async () => {
    if (!hostName.trim()) {
      setError('Please enter your name.')
      return
    }
    if (rangeMin >= rangeMax) {
      setError('Max must be greater than min.')
      return
    }
    setError(null)
    setLoading(true)

    try {
      const rounds = presetRounds ? parseInt(presetRounds) : null
      const { game: newGame } = await createGame(rangeMin, rangeMax, rounds)

      // Add host as a player
      const { joinGame } = await import('../services/gameService')
      const { player } = await joinGame(newGame.code, hostName.trim())
      sessionStorage.setItem('playerId', player.id)
      setMyPlayerId(player.id)

      // Persist assignment method so GameLobby can use it when starting
      sessionStorage.setItem('assignmentMethod', method)

      // Point the game's host_id at the host's actual player row
      const updatedGame = await setGameHost(newGame.id, player.id)
      setGame(updatedGame)

      const allPlayers = await getPlayers(newGame.id)
      setPlayers(allPlayers)
      setStep('waiting')
    } catch (e: any) {
      setError(e.message || 'Failed to create game.')
    } finally {
      setLoading(false)
    }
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

  // ─── FORM VIEW ───
  if (step === 'form') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black text-primary mb-2">🎯 Number Game</h1>
            <p className="text-neutral-dark/60">Host a new game</p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-neutral-light p-6 space-y-5">
            {/* Host name */}
            <div>
              <label className="block text-sm font-semibold text-neutral-dark mb-1.5">
                Your name
              </label>
              <input
                type="text"
                value={hostName}
                onChange={e => setHostName(e.target.value)}
                placeholder="e.g. Alex"
                maxLength={20}
                className="w-full px-4 py-3 border-2 border-neutral-light rounded-xl text-neutral-dark font-medium focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            {/* Number range */}
            <div>
              <label className="block text-sm font-semibold text-neutral-dark mb-1.5">
                Number range
              </label>
              <div className="flex gap-3 items-center">
                <input
                  type="number"
                  value={rangeMin}
                  onChange={e => setRangeMin(Number(e.target.value))}
                  min={1}
                  className="w-20 px-4 py-3 border-2 border-neutral-light rounded-xl text-neutral-dark font-medium text-center focus:outline-none focus:border-primary transition-colors"
                />
                <span className="text-neutral-dark/40 font-bold">to</span>
                <input
                  type="number"
                  value={rangeMax}
                  onChange={e => setRangeMax(Number(e.target.value))}
                  min={2}
                  className="w-20 px-4 py-3 border-2 border-neutral-light rounded-xl text-neutral-dark font-medium text-center focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            {/* Preset rounds */}
            <div>
              <label className="block text-sm font-semibold text-neutral-dark mb-1.5">
                Rounds <span className="text-neutral-dark/40 font-normal">(blank = play until opt-out)</span>
              </label>
              <input
                type="number"
                value={presetRounds}
                onChange={e => setPresetRounds(e.target.value)}
                placeholder="e.g. 3"
                min={1}
                className="w-full px-4 py-3 border-2 border-neutral-light rounded-xl text-neutral-dark font-medium focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            {/* Assignment method */}
            <div>
              <label className="block text-sm font-semibold text-neutral-dark mb-2">
                Number assignment
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'random' as const, label: '🎲 Random', desc: 'App assigns' },
                  { value: 'host_pick' as const, label: '✋ Host picks', desc: 'You assign' },
                  { value: 'shuffle' as const, label: '🔀 Shuffle', desc: 'Players submit' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setMethod(opt.value)}
                    className={`p-3 rounded-xl border-2 text-left transition-all
                      ${method === opt.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-neutral-light text-neutral-dark/70 hover:border-primary/40'
                      }
                    `}
                  >
                    <div className="font-semibold text-xs">{opt.label}</div>
                    <div className="text-xs opacity-60 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium">
                ⚠️ {error}
              </div>
            )}

            <button
              onClick={handleCreateGame}
              disabled={isLoading}
              className="w-full py-4 bg-primary text-white font-bold rounded-xl text-lg hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed touch-target"
            >
              {isLoading ? 'Creating game...' : 'Create Game →'}
            </button>
          </div>

          <p className="text-center text-sm text-neutral-dark/40 mt-4">
            Want to join instead?{' '}
            <button
              onClick={() => window.location.hash = '#join'}
              className="text-primary font-semibold underline"
            >
              Join a game
            </button>
          </p>
        </div>
      </div>
    )
  }

  // ─── WAITING LOBBY ───
  return (
    <div className="min-h-screen p-4" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      <style>{`@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
      <div className="max-w-md mx-auto">
        <div className="text-center mb-6" style={{ animation: 'slideUp 0.6s ease-out' }}>
          <p style={{ color: 'rgba(27,67,50,0.5)', fontSize: '14px', fontWeight: '500' }}>Game Code</p>
          <h1 style={{ fontSize: '48px', fontWeight: '900', color: '#059669', letterSpacing: '8px' }}>{game?.code}</h1>
          <p style={{ color: 'rgba(27,67,50,0.6)', marginTop: '8px' }}>Share to invite players</p>
        </div>

        {/* Game code card */}
        <div style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', borderRadius: '16px', padding: '20px', textAlign: 'center', marginBottom: '16px', boxShadow: '0 8px 20px rgba(5,150,105,0.25)' }}>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600', marginBottom: '8px' }}>Ready to share</p>
          <p style={{ fontSize: '36px', fontWeight: '900', color: 'white', letterSpacing: '6px' }}>{game?.code}</p>
          <button
            onClick={() => navigator.clipboard.writeText(game?.code || '')}
            style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', fontSize: '12px', cursor: 'pointer', marginTop: '8px', padding: '6px 14px', borderRadius: '8px', fontWeight: '600' }}
          >
            📋 Tap to copy
          </button>
        </div>

        {/* Player list */}
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 style={{ fontWeight: '700', color: '#1b4332' }}>Players Joined ({players.length})</h2>
            <button onClick={refreshPlayers} style={{ fontSize: '12px', color: '#059669', fontWeight: '600', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '8px' }}>↻ Refresh</button>
          </div>
          {players.length === 0 ? (
            <p style={{ color: 'rgba(27,67,50,0.4)', fontSize: '14px', textAlign: 'center', padding: '16px 0' }}>No players yet...</p>
          ) : (
            <div className="space-y-2">
              {players.map(p => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f0fdf4', borderRadius: '12px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '900', color: 'white', flexShrink: 0 }}>
                    {p.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span style={{ fontWeight: '600', color: '#1b4332', flex: 1 }}>{p.name}</span>
                  {sessionStorage.getItem('playerId') === p.id && (
                    <span style={{ fontSize: '11px', color: '#92400e', fontWeight: '600' }}>👑 you</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Host number overrides (if host_pick) */}
        {method === 'host_pick' && players.length > 0 && (
          <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', marginBottom: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '12px' }}>Assign Numbers</h2>
            <div className="space-y-3">
              {players.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <span style={{ flex: 1, fontWeight: '500', color: '#1b4332', fontSize: '14px' }}>{p.name}</span>
                  <input
                    type="number"
                    min={rangeMin}
                    max={rangeMax}
                    placeholder="?"
                    value={hostOverrides[p.id] || ''}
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

        {error && (
          <div style={{ background: 'rgba(255,224,130,0.15)', color: '#b45309', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', fontWeight: '500', marginBottom: '16px' }}>
            ⚠️ {error}
          </div>
        )}

        <button
          onClick={handleStartGame}
          disabled={isLoading || players.length < 2}
          style={{ width: '100%', padding: '16px', background: isLoading || players.length < 2 ? 'rgba(5,150,105,0.5)' : 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '900', borderRadius: '14px', border: 'none', fontSize: '18px', cursor: isLoading || players.length < 2 ? 'not-allowed' : 'pointer', minHeight: '48px', boxShadow: '0 8px 20px rgba(5,150,105,0.3)' }}
        >
          {isLoading ? '⏳ Starting...' : players.length < 2 ? `👥 Need ${2 - players.length} more` : '🚀 Start Game →'}
        </button>
      </div>
    </div>
  )
}
