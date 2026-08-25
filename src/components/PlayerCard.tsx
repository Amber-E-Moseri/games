import type { Player } from '../types/game'

interface PlayerCardProps {
  player: Player
  showNumber?: boolean
  isCurrentTurn?: boolean
  isMe?: boolean
  compact?: boolean
}

const STATUS_BADGE: Record<Player['status'], { label: string; color: string }> = {
  active: { label: 'Active', color: 'bg-green-100 text-green-700' },
  opted_out: { label: 'Opting out', color: 'bg-yellow-100 text-yellow-700' },
  eliminated: { label: 'Eliminated', color: 'bg-red-100 text-red-600' },
}

export function PlayerCard({
  player,
  showNumber = true,
  isCurrentTurn = false,
  isMe = false,
  compact = false,
}: PlayerCardProps) {
  const badge = STATUS_BADGE[player.status]
  const initials = player.name.slice(0, 2).toUpperCase()

  if (compact) {
    return (
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all
          ${isCurrentTurn ? 'border-primary bg-primary/10 shadow-sm' : 'border-neutral-light bg-white'}
          ${player.status === 'eliminated' ? 'opacity-50' : ''}
        `}
      >
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0
            ${isCurrentTurn ? 'bg-primary' : 'bg-neutral-dark/40'}
          `}
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-neutral-dark truncate">
            {player.name} {isMe && <span className="text-xs text-primary">(you)</span>}
          </p>
          <p className="text-xs text-neutral-dark/60">{player.total_points} pts</p>
        </div>
        {isCurrentTurn && (
          <span className="text-xs text-primary font-bold">◀</span>
        )}
      </div>
    )
  }

  return (
    <div
      className={`rounded-xl border-2 p-4 transition-all duration-200
        ${isCurrentTurn
          ? 'border-primary bg-primary/5 shadow-md ring-2 ring-primary/20'
          : 'border-neutral-light bg-white shadow-sm'
        }
        ${player.status === 'eliminated' ? 'opacity-50 grayscale' : ''}
      `}
    >
      {/* Header: Avatar + Name */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white flex-shrink-0
            ${isCurrentTurn ? 'bg-primary' : 'bg-neutral-dark/30'}
          `}
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-neutral-dark truncate">
            {player.name}
            {isMe && <span className="ml-1 text-xs text-primary font-medium">(you)</span>}
          </p>
          <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium mt-0.5 ${badge.color}`}>
            {badge.label}
          </span>
        </div>
      </div>

      {/* Number */}
      {showNumber && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-dark/60">Number</span>
          <span className="text-2xl font-black text-primary">
            {player.assigned_number === 0 ? '?' : player.assigned_number}
          </span>
        </div>
      )}

      {/* Points */}
      <div className="flex items-center justify-between mt-1">
        <span className="text-sm text-neutral-dark/60">Points</span>
        <span className="text-sm font-bold text-secondary-dark">
          {player.total_points}
        </span>
      </div>

      {/* Current turn indicator */}
      {isCurrentTurn && (
        <div className="mt-3 text-center text-xs font-bold text-primary bg-primary/10 rounded-lg py-1.5">
          🎤 Asking a question
        </div>
      )}
    </div>
  )
}
