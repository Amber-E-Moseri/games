import { useState, useEffect } from 'react'
import { useGameStore, useMyPlayer, useActivePlayers, useIsHost } from '../store/gameStore'
import {
  submitGuess,
  getGuessesForRound,
  scoreRound,
  advanceToNextRound,
  getPlayers,
  handleOptOut,
} from '../services/gameService'
import { Slider } from './Slider'
import { ScoreBoardWidget } from './ScoreBoardWidget'
import { clampToRange } from '../utils/gameLogic'
import type { Guess } from '../types/game'

type Phase = 'guess' | 'results'

export function GuessSubmissionScreen() {
  const {
    game, players, myPlayerId, myGuessRange,
    setGame, setPlayers, setCurrentRoundGuesses, currentRoundGuesses,
    setLoading, setError, isLoading, error,
  } = useGameStore()

  const myPlayer = useMyPlayer()
  const activePlayers = useActivePlayers()
  const isHost = useIsHost()

  const [phase, setPhase] = useState<Phase>('guess')
  const [myFinalGuess, setMyFinalGuess] = useState<number>(() => {
    if (myGuessRange?.currentGuess) return myGuessRange.currentGuess
    if (game) return Math.floor((game.number_range_min + game.number_range_max) / 2)
    return 50
  })
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [isOptingOut, setIsOptingOut] = useState(false)
  const [roundGuesses, setRoundGuesses] = useState<Guess[]>(currentRoundGuesses || [])

  const round = game?.current_round || 1

  // Poll for all guesses to be submitted
  useEffect(() => {
    if (phase !== 'guess') return
    const interval = setInterval(async () => {
      if (!game) return
      const guesses = await getGuessesForRound(game.id, round)
      setRoundGuesses(guesses)
      setCurrentRoundGuesses(guesses)

      const allSubmitted = activePlayers.every(p =>
        guesses.some(g => g.player_id === p.id)
      )
      if (allSubmitted && hasSubmitted) {
        clearInterval(interval)
        await showResults(guesses)
      }
    }, 2000)
    return () => clearInterval(interval)
  }, [phase, hasSubmitted, activePlayers.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const showResults = async (guesses: Guess[]) => {
    if (!game) return
    try {
      const updatedPlayers = await getPlayers(game.id)
      setPlayers(updatedPlayers)

      const actualNumbers: Record<string, number> = {}
      updatedPlayers.forEach(p => { actualNumbers[p.id] = p.assigned_number })

      if (isHost) {
        // Only host writes scores to avoid duplicate DB writes
        await scoreRound(game.id, round, updatedPlayers, guesses, actualNumbers)
      } else {
        // Wait for host to finish writing before reading scored results
        await new Promise(r => setTimeout(r, 1500))
      }

      // Re-fetch so all clients see scored distances and points
      const scoredGuesses = await getGuessesForRound(game.id, round)
      setRoundGuesses(scoredGuesses)
      setCurrentRoundGuesses(scoredGuesses)

      setPhase('results')
    } catch (e: any) {
      setError(e.message)
    }
  }

  const handleSubmitGuess = async () => {
    if (!game || !myPlayer || hasSubmitted) return
    const clamped = clampToRange(myFinalGuess, game.number_range_min, game.number_range_max)
    setLoading(true)
    setError(null)

    try {
      await submitGuess(game.id, myPlayer.id, round, clamped)
      setHasSubmitted(true)

      const guesses = await getGuessesForRound(game.id, round)
      setRoundGuesses(guesses)
      setCurrentRoundGuesses(guesses)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleOptOutSubmit = async () => {
    if (!game || !myPlayer) return
    setLoading(true)
    setError(null)

    try {
      // handleOptOut signature: (gameId, playerId, finalGuess, round, actualNumber, allPlayers)
      await handleOptOut(
        game.id,
        myPlayer.id,
        myFinalGuess,
        round,
        myPlayer.assigned_number,
        players
      )
      setHasSubmitted(true)
      setIsOptingOut(false)

      const guesses = await getGuessesForRound(game.id, round)
      setRoundGuesses(guesses)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleNextRound = async () => {
    if (!game) return
    setLoading(true)
    setError(null)

    try {
      const updatedPlayers = await getPlayers(game.id)
      await advanceToNextRound(game.id, updatedPlayers)

      const updatedGame = await import('../services/gameService').then(m => m.getGame(game.id))
      if (updatedGame) setGame(updatedGame)

      const refreshed = await getPlayers(game.id)
      setPlayers(refreshed)

      // App.tsx will detect if game status === 'finished' and show GameEndScreen
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (!game || !myPlayer) return null

  const myGuess = roundGuesses.find(g => g.player_id === myPlayerId)

  // ─── RESULTS PHASE ───
  if (phase === 'results') {
    const sortedGuesses = [...roundGuesses].sort((a, b) => a.distance_from_actual - b.distance_from_actual)
    const winner = sortedGuesses[0]
    const isWinner = winner?.player_id === myPlayerId

    return (
      <div className="min-h-screen bg-neutral-light">
        <div className="bg-primary text-white px-4 py-4 text-center">
          <p className="text-white/70 text-sm">Round {round} Results</p>
          <h1 className="text-2xl font-black">
            {isWinner ? '🎉 You won this round!' : `${players.find(p => p.id === winner?.player_id)?.name} wins!`}
          </h1>
        </div>

        <div className="max-w-md mx-auto p-4 space-y-4">
          {/* Round results */}
          <div className="bg-white rounded-2xl border border-neutral-light p-4 shadow-sm">
            <h2 className="font-bold text-neutral-dark mb-3">Guesses this round</h2>
            <div className="space-y-3">
              {sortedGuesses.map((g, i) => {
                const p = players.find(pl => pl.id === g.player_id)
                if (!p) return null
                const isMe = g.player_id === myPlayerId
                return (
                  <div
                    key={g.id}
                    className={`flex items-center gap-3 px-3 py-3 rounded-xl ${
                      i === 0 ? 'bg-primary/10 border border-primary/30' : 'bg-neutral-light/50'
                    } ${isMe ? 'ring-2 ring-secondary' : ''}`}
                  >
                    <span className="text-lg">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-neutral-dark">
                        {p.name} {isMe && <span className="text-xs text-primary">(you)</span>}
                      </p>
                      <p className="text-xs text-neutral-dark/60">
                        Guessed <strong>{g.final_guess}</strong> — actual was <strong>{p.assigned_number}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-neutral-dark/50">Off by</p>
                      <p className={`font-black text-lg ${g.distance_from_actual === 0 ? 'text-green-600' : i === 0 ? 'text-primary' : 'text-neutral-dark/60'}`}>
                        {g.distance_from_actual}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Updated scores */}
          <ScoreBoardWidget
            players={players}
            myPlayerId={myPlayerId}
            currentRound={round}
            totalRounds={game.preset_rounds}
          />

          {error && (
            <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium">
              ⚠️ {error}
            </div>
          )}

          {/* Continue/opt-out */}
          <div className="flex gap-3">
            {isHost ? (
              <button
                onClick={handleNextRound}
                disabled={isLoading}
                className="flex-1 py-4 bg-primary text-white font-bold rounded-xl text-base hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 touch-target"
              >
                {isLoading ? 'Loading...' : 'Next Round →'}
              </button>
            ) : (
              <div className="flex-1 py-4 bg-white border border-neutral-light rounded-xl text-center text-neutral-dark/50 text-sm font-medium">
                Waiting for host to continue...
              </div>
            )}
            <button
              onClick={() => setIsOptingOut(true)}
              className="px-4 py-4 bg-white border-2 border-accent/30 text-accent font-bold rounded-xl text-sm hover:bg-accent/5 active:scale-95 transition-all touch-target"
            >
              Opt Out
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── GUESS PHASE ───
  return (
    <div className="min-h-screen bg-neutral-light">
      <div className="bg-primary text-white px-4 py-4 text-center">
        <p className="text-white/70 text-sm">Round {round}</p>
        <h1 className="text-2xl font-black">Submit Your Final Guess!</h1>
        <p className="text-white/70 text-sm mt-1">
          {hasSubmitted
            ? `Waiting for others (${roundGuesses.length}/${activePlayers.length} submitted)`
            : 'All players have asked — lock in your guess'
          }
        </p>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Reveal: my actual number */}
        <div className="bg-white rounded-2xl border-2 border-primary/30 p-5 text-center shadow-sm">
          <p className="text-sm text-neutral-dark/60 mb-1">Your secret number is</p>
          <p className="text-7xl font-black text-primary">{myPlayer.assigned_number}</p>
          <p className="text-sm text-neutral-dark/60 mt-2">
            Range: {game.number_range_min} – {game.number_range_max}
          </p>
        </div>

        {/* Guess input */}
        {!hasSubmitted && (
          <div className="bg-white rounded-2xl border border-neutral-light p-4 shadow-sm">
            <h2 className="font-bold text-neutral-dark mb-4">What's your final guess?</h2>
            <Slider
              min={game.number_range_min}
              max={game.number_range_max}
              value={myFinalGuess}
              onChange={setMyFinalGuess}
              label="My guess"
              showRange={false}
            />
            <div className="mt-4 flex items-center gap-3">
              <span className="text-sm text-neutral-dark/60">Or type exact:</span>
              <input
                type="number"
                min={game.number_range_min}
                max={game.number_range_max}
                value={myFinalGuess}
                onChange={e => setMyFinalGuess(clampToRange(Number(e.target.value), game.number_range_min, game.number_range_max))}
                className="w-24 px-3 py-2 border-2 border-primary/30 rounded-xl text-center font-bold text-primary focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        )}

        {/* Submitted state */}
        {hasSubmitted && myGuess && (
          <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4 text-center">
            <p className="text-green-700 font-bold text-lg">✅ Guess submitted: {myGuess.final_guess}</p>
            <p className="text-green-600 text-sm mt-1">Waiting for others to submit...</p>
            <div className="mt-3 flex justify-center gap-1">
              {activePlayers.map(p => (
                <div
                  key={p.id}
                  className={`w-2 h-2 rounded-full ${roundGuesses.some(g => g.player_id === p.id) ? 'bg-green-500' : 'bg-green-200'}`}
                  title={p.name}
                />
              ))}
            </div>
          </div>
        )}

        {/* Opt-out modal */}
        {isOptingOut && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
              <h2 className="text-xl font-black text-neutral-dark mb-2">Opt Out?</h2>
              <p className="text-neutral-dark/70 text-sm mb-4">
                Submit your final guess and leave the game. If your guess is the closest, you still win this round! Otherwise you'll be eliminated.
              </p>
              <div className="mb-4">
                <Slider
                  min={game.number_range_min}
                  max={game.number_range_max}
                  value={myFinalGuess}
                  onChange={setMyFinalGuess}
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

        {error && (
          <div className="bg-accent/10 text-accent rounded-xl px-4 py-3 text-sm font-medium">
            ⚠️ {error}
          </div>
        )}

        {/* Submit + opt-out */}
        {!hasSubmitted && (
          <div className="flex gap-3">
            <button
              onClick={handleSubmitGuess}
              disabled={isLoading}
              className="flex-1 py-4 bg-primary text-white font-bold rounded-xl text-lg hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-50 touch-target"
            >
              {isLoading ? 'Submitting...' : `Submit: ${myFinalGuess} →`}
            </button>
            <button
              onClick={() => setIsOptingOut(true)}
              className="px-4 py-4 bg-white border-2 border-accent/30 text-accent font-bold rounded-xl text-sm hover:bg-accent/5 active:scale-95 transition-all touch-target"
            >
              Opt Out
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
