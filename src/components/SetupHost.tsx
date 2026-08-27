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
      <div className="min-h-screen bg-neutral-light flex items-center justify-center p-4">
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
    <div className="min-h-screen bg-neutral-light p-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-black text-primary mb-1">Waiting for players</h1>
          <p className="text-neutral-dark/60">Share the code to invite others</p>
        </div>

        {/* Game code */}
        <div className="bg-primary rounded-2xl p-6 text-center mb-4 shadow-lg">
          <p className="text-primary/60 text-sm font-medium mb-2">Game Code</p>
          <p className="text-5xl font-black text-white tracking-widest">{game?.code}</p>
          <button
            onClick={() => navigator.clipboard.writeText(game?.code || '')}
            className="mt-3 text-white/70 text-xs hover:text-white transition-colors"
          >
            📋 Tap to copy
          </button>
        </div>

        {/* Player list */}
        <div className="bg-white rounded-2xl border border-neutral-light p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-neutral-dark">Players joined</h2>
            <button onClick={refreshPlayers} className="text-xs text-primary font-medium">↻ Refresh</button>
          </div>
          {players.length === 0 ? (
            <p className="text-neutral-dark/40 text-sm text-center py-4">No players yet...</p>
          ) : (
            <div className="space-y-2">
              {players.map(p => (
                <div key={p.id} className="flex items-center gap-3 px-3 py-2 bg-neutral-light/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                    {p.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="font-medium text-neutral-dark">{p.name}</span>
                  {sessionStorage.getItem('playerId') === p.id && (
                    <span className="ml-auto text-xs text-primary font-medium">you (host)</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Host number overrides (if host_pick) */}
        {method === 'host_pick' && players.length > 0 && (
          <div className="bg-white rounded-2xl border border-neutral-light p-4 mb-4">
            <h2 className="font-bold text-neutral-dark mb-3">Assign numbers</h2>
            <div className="space-y-3">
              {players.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="flex-1 text-sm font-medium text-neutral-dark">{p.name}</span>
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
                    className="w-20 px-2 py-1.5 border-2 border-neutral-light rounded-lg text-center text-sm font-bold focus:outline-none focus:border-primary"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium mb-4">
            ⚠️ {error}
          </div>
        )}

        <button
          onClick={handleStartGame}
          disabled={isLoading || players.length < 2}
          className="w-full py-4 bg-primary text-white font-bold rounded-xl text-lg hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Starting...' : players.length < 2 ? `Need ${2 - players.length} more` : `Start Game (${players.length}) →`}
        </button>
      </div>
    </div>
  )
}
