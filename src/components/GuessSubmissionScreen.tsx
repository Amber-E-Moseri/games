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
      <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
        <style>{`
          @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
          @keyframes popIn { 0% { transform: scale(0.8); opacity: 0; } 50% { transform: scale(1.05); } 100% { transform: scale(1); opacity: 1; } }
        `}</style>
        <div style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', padding: '24px 16px', textAlign: 'center', boxShadow: '0 10px 30px rgba(5,150,105,0.3)', animation: 'slideUp 0.6s ease-out' }}>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>Round {round} Complete</p>
          <h1 style={{ fontSize: '32px', fontWeight: '900', marginTop: '8px', animation: 'popIn 0.8s cubic-bezier(0.68,-0.55,0.265,1.55)' }}>
            {isWinner ? '🎉 You Won!' : `🏆 ${players.find(p => p.id === winner?.player_id)?.name} Wins!`}
          </h1>
        </div>

        <div className="max-w-md mx-auto p-4 space-y-4">
          {/* Round results */}
          <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '12px' }}>Guesses this round</h2>
            <div className="space-y-3">
              {sortedGuesses.map((g, i) => {
                const p = players.find(pl => pl.id === g.player_id)
                if (!p) return null
                const isMe = g.player_id === myPlayerId
                return (
                  <div
                    key={g.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px',
                      background: i === 0 ? 'rgba(5,150,105,0.1)' : '#f0fdf4',
                      border: i === 0 ? '1px solid rgba(5,150,105,0.3)' : '1px solid transparent',
                      outline: isMe ? '2px solid #84cc16' : 'none',
                    }}
                  >
                    <span style={{ fontSize: '20px' }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: '600', color: '#1b4332' }}>
                        {p.name} {isMe && <span style={{ fontSize: '12px', color: '#059669' }}>(you)</span>}
                      </p>
                      <p style={{ fontSize: '12px', color: 'rgba(27,67,50,0.6)' }}>
                        Guessed <strong>{g.final_guess}</strong> — actual was <strong>{p.assigned_number}</strong>
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '11px', color: 'rgba(27,67,50,0.5)' }}>Off by</p>
                      <p style={{ fontWeight: '900', fontSize: '18px', color: g.distance_from_actual === 0 ? '#22c55e' : i === 0 ? '#059669' : 'rgba(27,67,50,0.6)' }}>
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
            <div style={{ background: 'rgba(255,224,130,0.15)', color: '#b45309', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', fontWeight: '500' }}>
              ⚠️ {error}
            </div>
          )}

          {/* Continue/opt-out */}
          <div className="flex gap-3">
            {isHost ? (
              <button
                onClick={handleNextRound}
                disabled={isLoading}
                style={{ flex: 1, padding: '16px', background: isLoading ? 'rgba(5,150,105,0.5)' : 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '900', borderRadius: '14px', border: 'none', fontSize: '16px', cursor: isLoading ? 'not-allowed' : 'pointer', minHeight: '48px', boxShadow: '0 6px 16px rgba(5,150,105,0.25)', opacity: isLoading ? 0.6 : 1 }}
              >
                {isLoading ? '⏳ Loading...' : 'Next Round →'}
              </button>
            ) : (
              <div style={{ flex: 1, padding: '16px', background: 'white', border: '1px solid #e8eef1', borderRadius: '14px', textAlign: 'center', color: 'rgba(27,67,50,0.5)', fontSize: '14px', fontWeight: '500' }}>
                Waiting for host to continue...
              </div>
            )}
            <button
              onClick={() => setIsOptingOut(true)}
              style={{ padding: '16px', background: 'white', color: '#d97706', fontWeight: '700', borderRadius: '14px', border: '2px solid #fde68a', fontSize: '14px', cursor: 'pointer', minHeight: '48px' }}
            >
              🚪 Opt Out
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── GUESS PHASE ───
  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      <style>{`
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes popIn { 0% { transform: scale(0.7); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
      `}</style>
      <div style={{ background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', padding: '24px 16px', textAlign: 'center', boxShadow: '0 10px 30px rgba(5,150,105,0.3)', animation: 'slideUp 0.6s ease-out' }}>
        <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>Round {round}</p>
        <h1 style={{ fontSize: '28px', fontWeight: '900', marginTop: '8px', animation: 'popIn 0.8s cubic-bezier(0.68,-0.55,0.265,1.55)' }}>🎯 Lock In Your Guess!</h1>
        <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px', marginTop: '8px', fontWeight: '500' }}>
          {hasSubmitted
            ? `⏳ Waiting (${roundGuesses.length}/${activePlayers.length} submitted)`
            : '⚡ All questions asked'
          }
        </p>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Reveal: my actual number */}
        <div style={{ background: 'linear-gradient(135deg, rgba(5,150,105,0.15) 0%, rgba(132,204,22,0.1) 100%)', borderRadius: '16px', border: '2px solid #059669', padding: '24px', textAlign: 'center', boxShadow: '0 8px 20px rgba(5,150,105,0.15)', animation: 'slideUp 0.6s ease-out' }}>
          <p style={{ fontSize: '13px', color: 'rgba(27,67,50,0.6)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600', marginBottom: '8px' }}>🔐 Your Secret Number</p>
          <p style={{ fontSize: '72px', fontWeight: '900', color: '#059669', margin: '8px 0', animation: 'popIn 0.8s cubic-bezier(0.68,-0.55,0.265,1.55)' }}>{myPlayer.assigned_number}</p>
          <p style={{ fontSize: '13px', color: 'rgba(27,67,50,0.6)', marginTop: '12px', fontWeight: '500' }}>Range: {game.number_range_min} – {game.number_range_max}</p>
        </div>

        {/* Guess input */}
        {!hasSubmitted && (
          <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '16px' }}>What's your final guess?</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '13px', fontWeight: '500', color: 'rgba(27,67,50,0.7)' }}>My guess</span>
                <span style={{ fontSize: '28px', fontWeight: '900', color: '#059669' }}>{myFinalGuess}</span>
              </div>
              <input
                type="range"
                min={game.number_range_min}
                max={game.number_range_max}
                value={myFinalGuess}
                onChange={e => setMyFinalGuess(Number(e.target.value))}
                style={{ width: '100%', height: '8px', borderRadius: '4px', background: '#e8eef1', outline: 'none', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(27,67,50,0.5)' }}>
                <span>{game.number_range_min}</span>
                <span>{game.number_range_max}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span style={{ fontSize: '13px', color: 'rgba(27,67,50,0.6)' }}>Or type exact:</span>
              <input
                type="number"
                min={game.number_range_min}
                max={game.number_range_max}
                value={myFinalGuess}
                onChange={e => setMyFinalGuess(clampToRange(Number(e.target.value), game.number_range_min, game.number_range_max))}
                style={{ width: '96px', padding: '8px 12px', border: '2px solid rgba(5,150,105,0.3)', borderRadius: '12px', textAlign: 'center', fontWeight: '700', color: '#059669', outline: 'none' }}
              />
            </div>
          </div>
        )}

        {/* Submitted state */}
        {hasSubmitted && myGuess && (
          <div style={{ background: 'rgba(34,197,94,0.05)', border: '2px solid rgba(34,197,94,0.2)', borderRadius: '16px', padding: '16px', textAlign: 'center' }}>
            <p style={{ color: '#16a34a', fontWeight: '700', fontSize: '18px' }}>✅ Guess submitted: {myGuess.final_guess}</p>
            <p style={{ color: '#22c55e', fontSize: '13px', marginTop: '8px' }}>Waiting for others to submit...</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '12px' }}>
              {activePlayers.map(p => (
                <div
                  key={p.id}
                  style={{ width: '8px', height: '8px', borderRadius: '50%', background: roundGuesses.some(g => g.player_id === p.id) ? '#22c55e' : 'rgba(34,197,94,0.3)' }}
                  title={p.name}
                />
              ))}
            </div>
          </div>
        )}

        {/* Opt-out modal */}
        {isOptingOut && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <div style={{ background: 'white', borderRadius: '16px', padding: '24px', maxWidth: '448px', width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#1b4332', marginBottom: '8px' }}>Opt Out?</h2>
              <p style={{ color: 'rgba(27,67,50,0.7)', fontSize: '14px', marginBottom: '16px' }}>
                Submit your final guess and leave the game. If your guess is the closest, you still win this round!
              </p>
              <div style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500', color: 'rgba(27,67,50,0.7)' }}>My final guess</span>
                  <span style={{ fontSize: '24px', fontWeight: '900', color: '#059669' }}>{myFinalGuess}</span>
                </div>
                <input
                  type="range"
                  min={game.number_range_min}
                  max={game.number_range_max}
                  value={myFinalGuess}
                  onChange={e => setMyFinalGuess(Number(e.target.value))}
                  style={{ width: '100%', height: '8px', borderRadius: '4px', background: '#e8eef1', outline: 'none', cursor: 'pointer' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setIsOptingOut(false)}
                  style={{ flex: 1, padding: '12px', background: '#f0fdf4', color: '#1b4332', fontWeight: '700', borderRadius: '12px', border: 'none', cursor: 'pointer' }}
                >
                  Stay In
                </button>
                <button
                  onClick={handleOptOutSubmit}
                  disabled={isLoading}
                  style={{ flex: 1, padding: '12px', background: '#d97706', color: 'white', fontWeight: '700', borderRadius: '12px', border: 'none', cursor: 'pointer', opacity: isLoading ? 0.6 : 1 }}
                >
                  {isLoading ? 'Opting out...' : 'Opt Out'}
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div style={{ background: 'rgba(255,224,130,0.15)', color: '#b45309', borderRadius: '12px', padding: '12px 16px', fontSize: '14px', fontWeight: '500' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Opt Out always visible */}
        <button
          onClick={() => setIsOptingOut(true)}
          style={{ width: '100%', padding: '16px', background: 'white', color: '#d97706', fontWeight: '700', borderRadius: '12px', border: '2px solid #fde68a', fontSize: '16px', cursor: 'pointer', minHeight: '44px' }}
        >
          🚪 Opt Out
        </button>

        {/* Submit */}
        {!hasSubmitted && (
          <button
            onClick={handleSubmitGuess}
            disabled={isLoading}
            style={{ width: '100%', padding: '16px', background: isLoading ? 'rgba(5,150,105,0.5)' : 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '900', borderRadius: '14px', border: 'none', fontSize: '18px', cursor: isLoading ? 'not-allowed' : 'pointer', minHeight: '48px', boxShadow: '0 8px 20px rgba(5,150,105,0.3)', opacity: isLoading ? 0.6 : 1 }}
          >
            {isLoading ? '⏳ Submitting...' : `🎯 Submit Guess: ${myFinalGuess} →`}
          </button>
        )}
      </div>
    </div>
  )
}
