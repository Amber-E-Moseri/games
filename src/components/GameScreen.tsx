import { useState, useEffect } from 'react'
import { useGameStore, useMyPlayer, useIsMyTurn, useCurrentPlayer, useActivePlayers } from '../store/gameStore'
import { recordTurn, advanceTurn, getGuessesForRound, getPlayers, getGame, handleOptOut, getTurnsForRound } from '../services/gameService'
import { PlayerCard } from './PlayerCard'
import { Slider } from './Slider'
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
    <div className="min-h-screen bg-neutral-light">
      {/* Top bar */}
      <div className="bg-primary text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div>
          <p className="text-white/70 text-xs">Round {round}{game.preset_rounds ? ` of ${game.preset_rounds}` : ''}</p>
          <p className="font-bold text-lg">
            {isMyTurn ? '🎤 Your turn!' : `🎤 ${currentPlayer?.name}'s turn`}
          </p>
        </div>
        <button
          onClick={() => setShowScores(!showScores)}
          className="text-white/80 text-sm hover:text-white transition-colors px-2 py-1 rounded-lg hover:bg-white/10"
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

      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Turn info banner */}
        <div className={`rounded-xl px-4 py-3 text-center font-bold text-lg ${
          isMyTurn
            ? 'bg-primary/10 text-primary border-2 border-primary/30'
            : 'bg-white text-neutral-dark border border-neutral-light'
        }`}>
          {isMyTurn
            ? '🎤 Ask a question to narrow down your number!'
            : `Waiting for ${currentPlayer?.name} to ask their question...`
          }
        </div>

        {/* Other players' numbers */}
        <div>
          <h2 className="text-sm font-bold text-neutral-dark/60 uppercase tracking-wide mb-3">
            Other players' numbers
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allPlayersWithoutMe.map(p => (
              <PlayerCard
                key={p.id}
                player={p}
                showNumber
                isCurrentTurn={p.id === currentPlayer?.id}
                isMe={false}
              />
            ))}
          </div>
        </div>

        {/* My guess range (slider) */}
        <div className={`bg-white rounded-2xl border-2 p-4 shadow-sm ${
          isMyTurn ? 'border-primary' : 'border-neutral-light'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-neutral-dark">Your guess</h2>
              <p className="text-xs text-neutral-dark/50">
                {isMyTurn ? 'Drag to narrow your range' : 'Locked — not your turn'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-neutral-dark/50">Your number is hidden 🔒</p>
            </div>
          </div>

          <Slider
            min={guessRange.min}
            max={guessRange.max}
            value={guessRange.currentGuess ?? Math.floor((guessRange.min + guessRange.max) / 2)}
            onChange={(guess: number) => updateMyGuessRange({ currentGuess: guess })}
            disabled={!isMyTurn}
            label="Your guess"
            showRange
            rangeMin={globalMin}
            rangeMax={globalMax}
          />

          {/* Manual input */}
          {isMyTurn && (
            <div className="mt-4 flex items-center gap-3">
              <span className="text-sm text-neutral-dark/60">Or type exact:</span>
              <input
                type="number"
                min={guessRange.min}
                max={guessRange.max}
                value={guessRange.currentGuess ?? ''}
                onChange={e => {
                  const v = Number(e.target.value)
                  if (!isNaN(v)) updateMyGuessRange({ currentGuess: v })
                }}
                className="w-24 px-3 py-2 border-2 border-primary/30 rounded-xl text-center font-bold text-primary focus:outline-none focus:border-primary"
              />
            </div>
          )}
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
              className="flex-1 py-4 bg-primary text-white font-bold rounded-xl text-base hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 touch-target"
            >
              {isLoading ? 'Advancing...' : 'Done — Next Player →'}
            </button>
          )}

          {/* Opt-out button always visible */}
          <button
            onClick={() => setIsOptingOut(true)}
            className="px-4 py-4 bg-white border-2 border-accent/30 text-accent font-bold rounded-xl text-sm hover:bg-accent/5 active:scale-95 transition-all touch-target"
          >
            Opt Out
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
