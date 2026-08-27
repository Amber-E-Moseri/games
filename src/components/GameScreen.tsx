import { useState, useEffect } from 'react'
import { useGameStore, useMyPlayer, useIsMyTurn, useCurrentPlayer, useActivePlayers } from '../store/gameStore'
import { recordTurn, advanceTurn, getGuessesForRound, getPlayers, getGame, handleOptOut, getTurnsForRound } from '../services/gameService'
import { RangeNarrower, Slider } from './Slider'
import { ScoreBoardWidget } from './ScoreBoardWidget'
import { isRoundComplete, clampToRange } from '../utils/gameLogic'
import type { Turn } from '../types/game'

export function GameScreen() {
  const {
    game, players, myPlayerId, myGuessRange,
    updateMyGuessRange, setCurrentRoundGuesses, setGame,
    setPlayers, setLoading, setError, isLoading, error,
  } = useGameStore()

  const myPlayer = useMyPlayer()
  const isMyTurn = useIsMyTurn()
  const currentPlayer = useCurrentPlayer()
  const activePlayers = useActivePlayers()

  const [localTurns, setLocalTurns] = useState<Turn[]>([])
  const [showScores, setShowScores] = useState(false)
  const [isOptingOut, setIsOptingOut] = useState(false)
  const [optOutGuess, setOptOutGuess] = useState<number>(() =>
    myGuessRange?.currentGuess ?? Math.floor(((game?.number_range_min ?? 1) + (game?.number_range_max ?? 100)) / 2)
  )

  const round = game?.current_round ?? 1
  const globalMin = game?.number_range_min ?? 1
  const globalMax = game?.number_range_max ?? 100

  // Sync turn progress from DB on mount and each new round
  useEffect(() => {
    if (!game) return
    getTurnsForRound(game.id, game.current_round).then(setLocalTurns).catch(() => {})
  }, [game?.id, game?.current_round]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!game || !myPlayer) return null

  const guessRange = myGuessRange || {
    playerId: myPlayerId || '',
    min: globalMin,
    max: globalMax,
    currentGuess: Math.floor((globalMin + globalMax) / 2),
  }

  // How many active players have taken turns this round
  const turnsTakenThisRound = localTurns.filter(t => t.round === round).length

  const handleOptOutSubmit = async () => {
    if (!game || !myPlayer) return
    setLoading(true)
    setError(null)
    try {
      await handleOptOut(
        game.id,
        myPlayer.id,
        clampToRange(optOutGuess, globalMin, globalMax),
        round,
        myPlayer.assigned_number,
        players
      )
      setIsOptingOut(false)
    } catch (e: any) {
      setError(e.message || 'Failed to opt out.')
    } finally {
      setLoading(false)
    }
  }

  const handleReady = async () => {
    if (!isMyTurn || !game || !myPlayer) return
    setLoading(true)
    setError(null)

    try {
      const turn = await recordTurn(
        game.id,
        round,
        myPlayer.id,
        game.current_turn_index
      )
      const newTurns = [...localTurns, turn]
      setLocalTurns(newTurns)

      const updatedPlayers = await getPlayers(game.id)
      setPlayers(updatedPlayers)

      // Get guesses for this round to check if round is complete
      const roundGuesses = await getGuessesForRound(game.id, round)
      const updatedGame = await getGame(game.id)

      if (!updatedGame) throw new Error('Game not found')

      const activePlayersOnly = updatedPlayers.filter(p => p.status === 'active')
      const roundDone = isRoundComplete(updatedGame, activePlayersOnly, roundGuesses)

      if (roundDone) {
        // All guesses submitted - advance to next round
        setCurrentRoundGuesses(roundGuesses)
        // Keep turn index the same; next screen will handle guess submission
      } else {
        // Advance to next active player's turn
        await advanceTurn(game.id, activePlayersOnly)
      }

      if (updatedGame) setGame(updatedGame)
    } catch (e: any) {
      setError(e.message || 'Failed to advance turn.')
    } finally {
      setLoading(false)
    }
  }

  const allPlayersWithoutMe = players.filter(p => p.id !== myPlayerId)

  // Determine if we're in "guessing phase" (all turns done, waiting for guesses)
  const isGuessingPhase = game.current_turn_index >= activePlayers.length

  if (isGuessingPhase) {
    return <GuessSubmissionPhase />
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      {/* Top bar */}
      <div style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 10px 20px -5px rgba(5,150,105,0.3)' }}>
        <div>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
            Round {round}{game.preset_rounds ? ` of ${game.preset_rounds}` : ''}
          </p>
          <p style={{ fontWeight: '900', fontSize: '20px', marginTop: '2px' }}>
            {isMyTurn ? '🎤 Your turn!' : `🎤 ${currentPlayer?.name}'s turn`}
          </p>
        </div>
        <button
          onClick={() => setShowScores(!showScores)}
          style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px', background: 'none', border: 'none', cursor: 'pointer', padding: '8px', borderRadius: '8px' }}
        >
          🏆 Scores
        </button>
      </div>

      {/* Score overlay */}
      {showScores && (
        <div className="absolute inset-0 bg-black/40 z-50 flex items-end" onClick={() => setShowScores(false)}>
          <div className="w-full max-w-md mx-auto p-4" onClick={e => e.stopPropagation()}>
            <ScoreBoardWidget
              players={players}
              myPlayerId={myPlayerId}
              currentRound={round}
              totalRounds={game.preset_rounds}
            />
            <button onClick={() => setShowScores(false)} className="w-full mt-3 py-3 bg-white rounded-xl font-bold text-neutral-dark">
              Close
            </button>
          </div>
        </div>
      )}

      <div style={{ maxWidth: '512px', margin: '0 auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Turn info banner */}
        <div style={{
          borderRadius: '16px',
          padding: '16px',
          textAlign: 'center',
          fontWeight: '700',
          fontSize: '17px',
          background: isMyTurn ? 'linear-gradient(135deg,rgba(5,150,105,0.15) 0%,rgba(132,204,22,0.1) 100%)' : 'white',
          color: isMyTurn ? '#059669' : '#1b4332',
          border: isMyTurn ? '2px solid #059669' : '1px solid #e8eef1',
          boxShadow: isMyTurn ? '0 4px 12px rgba(5,150,105,0.15)' : '0 1px 2px rgba(0,0,0,0.05)',
        }}>
          {isMyTurn
            ? '🎤 Ask a question to narrow down your number!'
            : `⏳ Waiting for ${currentPlayer?.name}...`
          }
        </div>

        {/* Other players' numbers */}
        <div>
          <h2 style={{ fontSize: '12px', fontWeight: '700', color: 'rgba(27,67,50,0.6)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
            Other players' numbers
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {allPlayersWithoutMe.map(p => (
              <div key={p.id} style={{
                borderRadius: '16px',
                border: p.id === currentPlayer?.id ? '2px solid #059669' : '2px solid #e8eef1',
                padding: '16px',
                background: p.id === currentPlayer?.id ? 'linear-gradient(135deg,rgba(5,150,105,0.1) 0%,rgba(132,204,22,0.05) 100%)' : 'white',
                boxShadow: p.id === currentPlayer?.id ? '0 8px 16px rgba(5,150,105,0.15)' : '0 2px 4px rgba(0,0,0,0.05)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: p.id === currentPlayer?.id ? '#059669' : 'rgba(27,67,50,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '900',
                    color: 'white',
                    flexShrink: 0,
                    boxShadow: p.id === currentPlayer?.id ? '0 4px 12px rgba(5,150,105,0.3)' : '0 2px 4px rgba(0,0,0,0.1)',
                  }}>
                    {p.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: '700', color: '#1b4332' }}>{p.name}</span>
                    {p.id === currentPlayer?.id && (
                      <p style={{ fontSize: '10px', color: '#059669', fontWeight: '600', marginTop: '2px' }}>🎤 Asking...</p>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: 'rgba(27,67,50,0.6)', fontWeight: '500' }}>Number</span>
                  <span style={{ fontSize: '28px', fontWeight: '900', color: '#059669' }}>
                    {p.assigned_number === 0 ? '?' : p.assigned_number}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* My guess range (narrower) */}
        <div style={{
          background: isMyTurn ? 'linear-gradient(135deg,rgba(5,150,105,0.08) 0%,rgba(132,204,22,0.05) 100%)' : 'white',
          borderRadius: '16px',
          border: isMyTurn ? '2px solid #059669' : '1px solid #e8eef1',
          padding: '16px',
          boxShadow: isMyTurn ? '0 8px 16px rgba(5,150,105,0.1)' : '0 2px 4px rgba(0,0,0,0.05)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <h2 style={{ fontWeight: '700', color: '#1b4332' }}>Your Guess</h2>
              <p style={{ fontSize: '12px', color: 'rgba(27,67,50,0.5)', fontWeight: '500' }}>
                {isMyTurn ? '🎯 Drag to narrow your range' : '🔒 Locked — not your turn'}
              </p>
            </div>
            <p style={{ fontSize: '12px', color: 'rgba(27,67,50,0.5)', fontWeight: '500' }}>Your number hidden 🔐</p>
          </div>

          <RangeNarrower
            globalMin={globalMin}
            globalMax={globalMax}
            rangeMin={guessRange.min}
            rangeMax={guessRange.max}
            currentGuess={guessRange.currentGuess ?? Math.floor((guessRange.min + guessRange.max) / 2)}
            onRangeChange={(min, max) => updateMyGuessRange({ min, max })}
            onGuessChange={(guess) => updateMyGuessRange({ currentGuess: guess })}
            disabled={!isMyTurn}
          />
        </div>

        {error && (
          <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium">
            ⚠️ {error}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3">
          {isMyTurn && (
            <button
              onClick={handleReady}
              disabled={isLoading}
              style={{ flex: 1, padding: '16px', background: isLoading ? 'rgba(5,150,105,0.5)' : 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '900', borderRadius: '14px', border: 'none', fontSize: '16px', cursor: isLoading ? 'not-allowed' : 'pointer', minHeight: '48px', boxShadow: '0 6px 20px rgba(5,150,105,0.3)' }}
            >
              {isLoading ? '⏳ Advancing...' : '✅ Done — Next Player →'}
            </button>
          )}

          {/* Opt-out button always visible */}
          <button
            onClick={() => setIsOptingOut(true)}
            style={{ padding: '16px', background: 'white', color: '#d97706', fontWeight: '700', borderRadius: '14px', border: '2px solid #fde68a', fontSize: '14px', cursor: 'pointer', minHeight: '48px', boxShadow: '0 4px 12px rgba(255,224,130,0.2)' }}
          >
            🚪 Opt Out
          </button>
        </div>

        {/* Turn progress */}
        <div className="bg-white rounded-xl border border-neutral-light p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-neutral-dark/60 uppercase tracking-wide">Turn progress</span>
            <span className="text-xs text-neutral-dark/40">{turnsTakenThisRound}/{activePlayers.length} done</span>
          </div>
          <div className="flex gap-1">
            {activePlayers.map((p) => {
              const hasTaken = localTurns.some(t => t.round === round && t.player_id === p.id)
              const isCurrent = p.id === currentPlayer?.id
              return (
                <div
                  key={p.id}
                  className={`flex-1 h-2 rounded-full transition-all ${
                    hasTaken ? 'bg-primary' : isCurrent ? 'bg-secondary' : 'bg-neutral-light'
                  }`}
                  title={p.name}
                />
              )
            })}
          </div>
        </div>

        {/* Compact score */}
        <ScoreBoardWidget
          players={players}
          myPlayerId={myPlayerId}
          currentRound={round}
          totalRounds={game.preset_rounds}
          compact
        />
      </div>

      {/* Opt-out confirmation modal */}
      {isOptingOut && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h2 className="text-xl font-black text-neutral-dark mb-2">Opt Out?</h2>
            <p className="text-neutral-dark/70 text-sm mb-4">
              Submit your final guess and leave the game. If your guess is the closest, you still win this round!
            </p>
            <div className="mb-4">
              <Slider
                min={globalMin}
                max={globalMax}
                value={optOutGuess}
                onChange={setOptOutGuess}
                label="My final guess"
                showRange={false}
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsOptingOut(false)}
                className="flex-1 py-3 bg-neutral-light text-neutral-dark font-bold rounded-xl hover:bg-neutral-light/70 active:scale-95 transition-all"
              >
                Stay In
              </button>
              <button
                onClick={handleOptOutSubmit}
                disabled={isLoading}
                className="flex-1 py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent-dark active:scale-95 transition-all disabled:opacity-50"
              >
                {isLoading ? 'Opting out...' : 'Opt Out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Guess Submission Phase (inline, shown when all turns done)
// ─────────────────────────────────────────────

function GuessSubmissionPhase() {
  return <GuessSubmissionScreen />
}

// Import lazily to avoid circular reference
import { GuessSubmissionScreen } from './GuessSubmissionScreen'
