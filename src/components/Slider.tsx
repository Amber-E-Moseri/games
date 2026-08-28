interface SliderProps {
  min: number
  max: number
  value: number
  onChange: (value: number) => void
  disabled?: boolean
  label?: string
  showRange?: boolean
  rangeMin?: number
  rangeMax?: number
}

export function Slider({
  min,
  max,
  value,
  onChange,
  disabled = false,
  label,
  showRange = true,
  rangeMin,
  rangeMax,
}: SliderProps) {
  const displayMin = rangeMin ?? min
  const displayMax = rangeMax ?? max

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value)
    onChange(v)
  }

  const percentage = max === min ? 50 : ((value - min) / (max - min)) * 100

  return (
    <div className="w-full space-y-3">
      {/* Label + Current value */}
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-dark/70">{label}</span>
          <span className={`text-2xl font-black ${disabled ? 'text-neutral-dark/30' : 'text-primary'}`}>
            {value}
          </span>
        </div>
      )}

      {/* Slider track */}
      <div className="relative">
        {/* Track fill */}
        <div
          className="absolute top-1/2 left-0 h-2 rounded-full -translate-y-1/2 pointer-events-none"
          style={{
            width: `${percentage}%`,
            background: disabled ? '#9ca3af' : '#1a4d5c',
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          className="relative w-full h-2 rounded-full bg-neutral-light appearance-none cursor-pointer disabled:cursor-not-allowed"
          style={{ touchAction: 'none' }}
        />
      </div>

      {/* Range labels */}
      {showRange && (
        <div className="flex justify-between text-xs text-neutral-dark/50">
          <span>{displayMin}</span>
          <span className={`font-bold ${disabled ? 'text-neutral-dark/30' : 'text-primary/60'}`}>
            Narrowed: {displayMin} – {displayMax}
          </span>
          <span>{displayMax}</span>
        </div>
      )}

      {disabled && (
        <p className="text-center text-xs text-neutral-dark/40 italic">
          🔒 Locked — not your turn
        </p>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Dual-bound range narrower (mobile-friendly)
// ─────────────────────────────────────────────

interface RangeNarrowerProps {
  globalMin: number
  globalMax: number
  rangeMin: number
  rangeMax: number
  currentGuess: number
  onRangeChange: (min: number, max: number) => void
  onGuessChange: (guess: number) => void
  disabled?: boolean
}

export function RangeNarrower({
  globalMin,
  globalMax,
  rangeMin,
  rangeMax,
  currentGuess,
  onRangeChange,
  onGuessChange,
  disabled = false,
}: RangeNarrowerProps) {
  const span = globalMax - globalMin || 1
  const pctLeft  = ((rangeMin - globalMin) / span) * 100
  const pctRight = ((rangeMax - globalMin) / span) * 100
  const pctGuess = ((currentGuess - globalMin) / span) * 100

  const adjustMin = (delta: number) => {
    const next = Math.max(globalMin, Math.min(rangeMax - 1, rangeMin + delta))
    onRangeChange(next, rangeMax)
    if (currentGuess < next) onGuessChange(next)
  }

  const adjustMax = (delta: number) => {
    const next = Math.max(rangeMin + 1, Math.min(globalMax, rangeMax + delta))
    onRangeChange(rangeMin, next)
    if (currentGuess > next) onGuessChange(next)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Visual track diagram */}
      <div style={{ position: 'relative', height: '40px', margin: '0 4px' }}>
        {/* Full-range track */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          right: 0,
          height: '12px',
          background: '#e8eef1',
          borderRadius: '6px',
          transform: 'translateY(-50%)',
        }} />
        {/* Narrowed band */}
        <div style={{
          position: 'absolute',
          top: '50%',
          height: '12px',
          background: 'rgba(5,150,105,0.2)',
          borderRadius: '6px',
          transform: 'translateY(-50%)',
          left: `${pctLeft}%`,
          width: `${pctRight - pctLeft}%`,
        }} />
        {/* Range end markers */}
        <div style={{
          position: 'absolute',
          top: '50%',
          width: '12px',
          height: '12px',
          background: 'rgba(5,150,105,0.6)',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          left: `${pctLeft}%`,
        }} />
        <div style={{
          position: 'absolute',
          top: '50%',
          width: '12px',
          height: '12px',
          background: 'rgba(5,150,105,0.6)',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          left: `${pctRight}%`,
        }} />
        {/* Guess marker */}
        <div style={{
          position: 'absolute',
          top: '50%',
          width: '20px',
          height: '20px',
          background: '#059669',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          left: `${pctGuess}%`,
          boxShadow: '0 2px 8px rgba(5,150,105,0.4)',
          border: '3px solid white',
        }} />
        {/* Axis labels */}
        <span style={{ position: 'absolute', top: '100%', left: 0, fontSize: '12px', color: 'rgba(27,67,50,0.4)', marginTop: '4px' }}>
          {globalMin}
        </span>
        <span style={{ position: 'absolute', top: '100%', right: 0, fontSize: '12px', color: 'rgba(27,67,50,0.4)', marginTop: '4px' }}>
          {globalMax}
        </span>
      </div>

      {/* Lower bound stepper */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '13px', fontWeight: '600', color: 'rgba(27,67,50,0.7)', width: '96px', flexShrink: 0 }}>
          Lower bound
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
          <button
            onClick={() => adjustMin(-1)}
            disabled={disabled || rangeMin <= globalMin}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#f3f4f6',
              color: '#1b4332',
              fontWeight: '900',
              fontSize: '18px',
              border: 'none',
              cursor: disabled || rangeMin <= globalMin ? 'not-allowed' : 'pointer',
              opacity: (disabled || rangeMin <= globalMin) ? 0.3 : 1,
              transition: 'all 150ms',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
            onMouseUp={e => e.currentTarget.style.transform = ''}
          >
            −
          </button>
          <span style={{ flex: 1, textAlign: 'center', fontSize: '24px', fontWeight: '900', color: '#059669' }}>
            {rangeMin}
          </span>
          <button
            onClick={() => adjustMin(+1)}
            disabled={disabled || rangeMin >= rangeMax - 1}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#f3f4f6',
              color: '#1b4332',
              fontWeight: '900',
              fontSize: '18px',
              border: 'none',
              cursor: disabled || rangeMin >= rangeMax - 1 ? 'not-allowed' : 'pointer',
              opacity: (disabled || rangeMin >= rangeMax - 1) ? 0.3 : 1,
              transition: 'all 150ms',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
            onMouseUp={e => e.currentTarget.style.transform = ''}
          >
            +
          </button>
        </div>
      </div>

      {/* Guess slider */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '14px', fontWeight: '600', color: '#1b4332' }}>My guess</span>
          <span style={{ fontSize: '32px', fontWeight: '900', color: '#059669' }}>{currentGuess}</span>
        </div>
        <input
          type="range"
          min={rangeMin}
          max={rangeMax}
          value={currentGuess}
          disabled={disabled}
          onChange={e => onGuessChange(Number(e.target.value))}
          style={{
            width: '100%',
            height: '8px',
            borderRadius: '4px',
            background: '#e8eef1',
            outline: 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(27,67,50,0.5)', marginTop: '4px' }}>
          <span>{rangeMin}</span>
          <span>{rangeMax}</span>
        </div>
      </div>

      {/* Upper bound stepper */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '13px', fontWeight: '600', color: 'rgba(27,67,50,0.7)', width: '96px', flexShrink: 0 }}>
          Upper bound
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
          <button
            onClick={() => adjustMax(-1)}
            disabled={disabled || rangeMax <= rangeMin + 1}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#f3f4f6',
              color: '#1b4332',
              fontWeight: '900',
              fontSize: '18px',
              border: 'none',
              cursor: disabled || rangeMax <= rangeMin + 1 ? 'not-allowed' : 'pointer',
              opacity: (disabled || rangeMax <= rangeMin + 1) ? 0.3 : 1,
              transition: 'all 150ms',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
            onMouseUp={e => e.currentTarget.style.transform = ''}
          >
            −
          </button>
          <span style={{ flex: 1, textAlign: 'center', fontSize: '24px', fontWeight: '900', color: '#059669' }}>
            {rangeMax}
          </span>
          <button
            onClick={() => adjustMax(+1)}
            disabled={disabled || rangeMax >= globalMax}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#f3f4f6',
              color: '#1b4332',
              fontWeight: '900',
              fontSize: '18px',
              border: 'none',
              cursor: disabled || rangeMax >= globalMax ? 'not-allowed' : 'pointer',
              opacity: (disabled || rangeMax >= globalMax) ? 0.3 : 1,
              transition: 'all 150ms',
            }}
            onMouseDown={e => e.currentTarget.style.transform = 'scale(0.95)'}
            onMouseUp={e => e.currentTarget.style.transform = ''}
          >
            +
          </button>
        </div>
      </div>

      {disabled && (
        <p style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(27,67,50,0.4)', fontStyle: 'italic' }}>
          🔒 Locked — not your turn
        </p>
      )}
    </div>
  )
}
