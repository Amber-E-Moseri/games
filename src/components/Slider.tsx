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
// Dual-handle range slider for narrowing down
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
  return (
    <div className="space-y-4">
      {/* Lower bound */}
      <div>
        <div className="flex justify-between text-xs text-neutral-dark/60 mb-1">
          <span>Lower bound</span>
          <span className="font-bold text-primary">{rangeMin}</span>
        </div>
        <input
          type="range"
          min={globalMin}
          max={rangeMax - 1}
          value={rangeMin}
          disabled={disabled}
          onChange={e => {
            const v = Number(e.target.value)
            onRangeChange(v, rangeMax)
            if (currentGuess < v) onGuessChange(v)
          }}
          className="w-full"
        />
      </div>

      {/* Current guess */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm font-semibold text-neutral-dark">My guess</span>
          <span className="text-3xl font-black text-primary">{currentGuess}</span>
        </div>
        <input
          type="range"
          min={rangeMin}
          max={rangeMax}
          value={currentGuess}
          disabled={disabled}
          onChange={e => onGuessChange(Number(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-neutral-dark/40 mt-1">
          <span>{rangeMin}</span>
          <span>{rangeMax}</span>
        </div>
      </div>

      {/* Upper bound */}
      <div>
        <div className="flex justify-between text-xs text-neutral-dark/60 mb-1">
          <span>Upper bound</span>
          <span className="font-bold text-primary">{rangeMax}</span>
        </div>
        <input
          type="range"
          min={rangeMin + 1}
          max={globalMax}
          value={rangeMax}
          disabled={disabled}
          onChange={e => {
            const v = Number(e.target.value)
            onRangeChange(rangeMin, v)
            if (currentGuess > v) onGuessChange(v)
          }}
          className="w-full"
        />
      </div>

      {disabled && (
        <p className="text-center text-xs text-neutral-dark/40 italic py-1">
          🔒 Slider locked — not your turn
        </p>
      )}
    </div>
  )
}
