import { useGameStore } from '../store/gameStore'
import { getOverallWinner } from '../utils/gameLogic'
import { clearSession } from '../hooks/useGameSync'

export function GameEndScreen() {
  const { game, players, reset, myPlayerId } = useGameStore()

  if (!game) return null

  const sortedPlayers = [...players].sort((a, b) => b.total_points - a.total_points)
  const winner = getOverallWinner(players)
  const iWon = winner?.id === myPlayerId

  const handlePlayAgain = () => {
    clearSession()
    reset()
    window.location.reload()
  }

  return (
    <div className="min-h-screen bg-neutral-light">
      {/* Hero banner */}
      <div className={`py-10 text-center text-white px-4 ${iWon ? 'bg-primary' : 'bg-neutral-dark'}`}>
        <p className="text-6xl mb-3">{iWon ? '🎉' : '🎯'}</p>
        <h1 className="text-3xl font-black mb-2">
          {iWon
            ? 'You won!'
            : winner
            ? `${winner.name} wins!`
            : "It's a tie!"
          }
        </h1>
        <p className="text-white/70">Game over — {game.preset_rounds ? `${game.preset_rounds} rounds` : 'all rounds'} complete</p>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Final scores */}
        <div className="bg-white rounded-2xl border border-neutral-light p-4 shadow-sm overflow-hidden">
          <h2 className="font-bold text-neutral-dark mb-3">Final Standings</h2>
          <div className="space-y-2">
            {sortedPlayers.map((player, i) => {
              const isWinner = player.id === winner?.id
              const isMe = player.id === myPlayerId
              return (
                <div
                  key={player.id}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all
                    ${isWinner ? 'bg-primary/10 border border-primary/30' : 'bg-neutral-light/50'}
                    ${isMe ? 'ring-2 ring-secondary' : ''}
                    ${player.status === 'eliminated' ? 'opacity-60' : ''}
                  `}
                >
                  <span className="text-xl">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                  </span>
                  <div className="flex-1">
                    <p className={`font-bold ${isWinner ? 'text-primary' : 'text-neutral-dark'}`}>
                      {player.name}
                      {isMe && <span className="ml-1 text-xs opacity-60">(you)</span>}
                    </p>
                    <p className="text-xs text-neutral-dark/50 capitalize">
                      {player.status === 'eliminated' ? '❌ eliminated' : '✅ active'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-black ${isWinner ? 'text-primary' : 'text-neutral-dark/70'}`}>
                      {player.total_points}
                    </p>
                    <p className="text-xs text-neutral-dark/40">pts</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Game stats */}
        <div className="bg-white rounded-2xl border border-neutral-light p-4 shadow-sm">
          <h2 className="font-bold text-neutral-dark mb-3">Game Stats</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center bg-neutral-light/50 rounded-xl p-3">
              <p className="text-2xl font-black text-primary">{game.current_round - 1}</p>
              <p className="text-xs text-neutral-dark/60">Rounds played</p>
            </div>
            <div className="text-center bg-neutral-light/50 rounded-xl p-3">
              <p className="text-2xl font-black text-primary">{players.length}</p>
              <p className="text-xs text-neutral-dark/60">Players</p>
            </div>
            <div className="text-center bg-neutral-light/50 rounded-xl p-3">
              <p className="text-2xl font-black text-primary">
                {game.number_range_min}–{game.number_range_max}
              </p>
              <p className="text-xs text-neutral-dark/60">Number range</p>
            </div>
            <div className="text-center bg-neutral-light/50 rounded-xl p-3">
              <p className="text-2xl font-black text-primary">
                {Math.max(...players.map(p => p.total_points))}
              </p>
              <p className="text-xs text-neutral-dark/60">Highest score</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handlePlayAgain}
            className="flex-1 py-4 bg-primary text-white font-bold rounded-xl text-base hover:bg-primary-dark active:scale-95 transition-all touch-target"
          >
            🎯 Play Again
          </button>
          <button
            onClick={() => { clearSession(); reset() }}
            className="px-5 py-4 bg-white border-2 border-neutral-light text-neutral-dark font-bold rounded-xl text-sm hover:bg-neutral-light active:scale-95 transition-all touch-target"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  )
}
