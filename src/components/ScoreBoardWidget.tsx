import type { Player } from '../types/game'

interface ScoreBoardWidgetProps {
  players: Player[]
  myPlayerId?: string | null
  currentRound?: number
  totalRounds?: number | null
  compact?: boolean
}

export function ScoreBoardWidget({
  players,
  myPlayerId,
  currentRound = 1,
  totalRounds,
  compact = false,
}: ScoreBoardWidgetProps) {
  const sorted = [...players].sort((a, b) => b.total_points - a.total_points)

  if (compact) {
    return (
      <div className="bg-white rounded-xl border border-neutral-light p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-neutral-dark/60 uppercase tracking-wide">Score</h3>
          <span className="text-xs text-neutral-dark/60">
            R{currentRound}{totalRounds ? `/${totalRounds}` : ''}
          </span>
        </div>
        <div className="space-y-1">
          {sorted.map((player, i) => (
            <div
              key={player.id}
              className={`flex items-center gap-2 px-2 py-1 rounded-lg text-sm
                ${player.id === myPlayerId ? 'bg-primary/10' : ''}
                ${player.status === 'eliminated' ? 'opacity-40' : ''}
              `}
            >
              <span className="text-xs text-neutral-dark/40 w-4">{i + 1}.</span>
              <span className={`flex-1 font-medium truncate ${player.id === myPlayerId ? 'text-primary' : 'text-neutral-dark'}`}>
                {player.name}
              </span>
              <span className="font-bold text-neutral-dark">{player.total_points}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-neutral-light shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-primary px-4 py-3 flex items-center justify-between">
        <h3 className="text-white font-bold text-sm">🏆 Scoreboard</h3>
        <span className="text-white/80 text-xs">
          Round {currentRound}{totalRounds ? ` of ${totalRounds}` : ''}
        </span>
      </div>

      {/* Scores */}
      <div className="divide-y divide-neutral-light">
        {sorted.map((player, i) => {
          const isLeading = i === 0 && player.total_points > 0
          return (
            <div
              key={player.id}
              className={`flex items-center gap-3 px-4 py-3 transition-colors
                ${player.id === myPlayerId ? 'bg-primary/5' : ''}
                ${player.status === 'eliminated' ? 'opacity-40' : ''}
              `}
            >
              <span className="text-base font-black text-neutral-dark/40 w-6 text-center">
                {i === 0 && player.total_points > 0 ? '🥇' : i === 1 && player.total_points > 0 ? '🥈' : i === 2 && player.total_points > 0 ? '🥉' : `${i + 1}`}
              </span>
              <span className={`flex-1 font-semibold ${player.id === myPlayerId ? 'text-primary' : 'text-neutral-dark'}`}>
                {player.name}
                {player.id === myPlayerId && <span className="ml-1 text-xs opacity-60">(you)</span>}
              </span>
              <div className="text-right">
                <span className={`text-lg font-black ${isLeading ? 'text-accent' : 'text-neutral-dark'}`}>
                  {player.total_points}
                </span>
                <span className="text-xs text-neutral-dark/40 ml-1">pts</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
