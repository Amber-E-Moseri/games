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
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)' }}>
      <style>{`
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes popIn { 0% { transform: scale(0.7); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
      `}</style>
      {/* Hero banner */}
      <div style={{ padding: '48px 16px', textAlign: 'center', color: 'white', background: iWon ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' : 'linear-gradient(135deg, #1b4332 0%, #0f2618 100%)', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', animation: 'slideUp 0.6s ease-out' }}>
        <p style={{ fontSize: '56px', marginBottom: '12px', display: 'block', animation: 'popIn 0.8s cubic-bezier(0.68,-0.55,0.265,1.55)' }}>{iWon ? '🎉' : '🎯'}</p>
        <h1 style={{ fontSize: '40px', fontWeight: '900', marginBottom: '12px', animation: 'popIn 1s cubic-bezier(0.68,-0.55,0.265,1.55)' }}>
          {iWon ? 'You Won! 👑' : winner ? `${winner.name} Wins!` : "It's a tie!"}
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '600' }}>
          {game.preset_rounds ? `${game.preset_rounds} rounds` : `${game.current_round - 1} rounds`} completed
        </p>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {/* Final scores */}
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '12px' }}>Final Standings</h2>
          <div className="space-y-2">
            {sortedPlayers.map((player, i) => {
              const isWinner = player.id === winner?.id
              const isMe = player.id === myPlayerId
              return (
                <div
                  key={player.id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px',
                    background: isWinner ? 'rgba(5,150,105,0.1)' : '#f0fdf4',
                    border: isWinner ? '1px solid rgba(5,150,105,0.3)' : '1px solid transparent',
                    outline: isMe ? '2px solid #84cc16' : 'none',
                    opacity: player.status === 'eliminated' ? 0.6 : 1,
                  }}
                >
                  <span style={{ fontSize: '20px' }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                  </span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: '600', color: isWinner ? '#059669' : '#1b4332' }}>
                      {player.name}
                      {isMe && <span style={{ marginLeft: '4px', fontSize: '12px', opacity: 0.6 }}>(you)</span>}
                    </p>
                    <p style={{ fontSize: '12px', color: 'rgba(27,67,50,0.5)' }}>
                      {player.status === 'eliminated' ? '❌ eliminated' : '✅ active'}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontSize: '20px', fontWeight: '900', color: isWinner ? '#059669' : 'rgba(27,67,50,0.7)' }}>
                      {player.total_points}
                    </p>
                    <p style={{ fontSize: '11px', color: 'rgba(27,67,50,0.4)' }}>pts</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Game stats */}
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e8eef1', padding: '16px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontWeight: '700', color: '#1b4332', marginBottom: '12px' }}>Game Stats</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: game.current_round - 1, label: 'Rounds played' },
              { value: players.length, label: 'Players' },
              { value: `${game.number_range_min}–${game.number_range_max}`, label: 'Number range' },
              { value: Math.max(...players.map(p => p.total_points)), label: 'Highest score' },
            ].map(stat => (
              <div key={stat.label} style={{ textAlign: 'center', background: '#f0fdf4', borderRadius: '12px', padding: '12px' }}>
                <p style={{ fontSize: '24px', fontWeight: '900', color: '#059669' }}>{stat.value}</p>
                <p style={{ fontSize: '12px', color: 'rgba(27,67,50,0.6)' }}>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handlePlayAgain}
            style={{ flex: 1, padding: '16px', background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', color: 'white', fontWeight: '700', borderRadius: '12px', border: 'none', fontSize: '16px', cursor: 'pointer', minHeight: '44px', boxShadow: '0 6px 16px rgba(5,150,105,0.25)' }}
          >
            🎯 Play Again
          </button>
          <button
            onClick={() => { clearSession(); reset() }}
            style={{ padding: '16px', background: 'white', color: '#1b4332', fontWeight: '700', borderRadius: '12px', border: '2px solid #e8eef1', fontSize: '14px', cursor: 'pointer', minHeight: '44px' }}
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  )
}
