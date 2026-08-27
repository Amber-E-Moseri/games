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
    <div className="space-y-5">
      {/* Visual track diagram */}
      <div className="relative h-10 mx-1">
        {/* Full-range track */}
        <div className="absolute top-1/2 left-0 right-0 h-3 bg-neutral-light rounded-full -translate-y-1/2" />
        {/* Narrowed band */}
        <div
          className="absolute top-1/2 h-3 bg-primary/25 rounded-full -translate-y-1/2"
          style={{ left: `${pctLeft}%`, width: `${pctRight - pctLeft}%` }}
        />
        {/* Range end markers */}
        <div
          className="absolute top-1/2 w-3 h-3 bg-primary/60 rounded-full -translate-y-1/2 -translate-x-1/2"
          style={{ left: `${pctLeft}%` }}
        />
        <div
          className="absolute top-1/2 w-3 h-3 bg-primary/60 rounded-full -translate-y-1/2 -translate-x-1/2"
          style={{ left: `${pctRight}%` }}
        />
        {/* Guess marker */}
        <div
          className="absolute top-1/2 w-5 h-5 bg-primary rounded-full -translate-y-1/2 -translate-x-1/2 shadow border-2 border-white"
          style={{ left: `${pctGuess}%` }}
        />
        {/* Axis labels */}
        <span className="absolute top-full mt-1 left-0 text-xs text-neutral-dark/40">{globalMin}</span>
        <span className="absolute top-full mt-1 right-0 text-xs text-neutral-dark/40">{globalMax}</span>
      </div>

      {/* Lower bound stepper */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-neutral-dark/60 w-24 shrink-0">Lower bound</span>
        <div className="flex items-center gap-2 flex-1">
          <button
            onClick={() => adjustMin(-1)}
            disabled={disabled || rangeMin <= globalMin}
            className="w-11 h-11 rounded-xl bg-neutral-light text-neutral-dark font-black text-xl disabled:opacity-30 active:scale-95 transition-all touch-target flex items-center justify-center select-none"
          >−</button>
          <span className="flex-1 text-center text-2xl font-black text-primary">{rangeMin}</span>
          <button
            onClick={() => adjustMin(+1)}
            disabled={disabled || rangeMin >= rangeMax - 1}
            className="w-11 h-11 rounded-xl bg-neutral-light text-neutral-dark font-black text-xl disabled:opacity-30 active:scale-95 transition-all touch-target flex items-center justify-center select-none"
          >+</button>
        </div>
      </div>

      {/* Guess slider */}
      <div>
        <div className="flex items-center justify-between mb-2">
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
          className="w-full h-2 rounded-full bg-neutral-light appearance-none cursor-pointer disabled:cursor-not-allowed"
          style={{ touchAction: 'none' }}
        />
        <div className="flex justify-between text-xs text-neutral-dark/40 mt-1">
          <span>{rangeMin}</span>
          <span>{rangeMax}</span>
        </div>
      </div>

      {/* Upper bound stepper */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-neutral-dark/60 w-24 shrink-0">Upper bound</span>
        <div className="flex items-center gap-2 flex-1">
          <button
            onClick={() => adjustMax(-1)}
            disabled={disabled || rangeMax <= rangeMin + 1}
            className="w-11 h-11 rounded-xl bg-neutral-light text-neutral-dark font-black text-xl disabled:opacity-30 active:scale-95 transition-all touch-target flex items-center justify-center select-none"
          >−</button>
          <span className="flex-1 text-center text-2xl font-black text-primary">{rangeMax}</span>
          <button
            onClick={() => adjustMax(+1)}
            disabled={disabled || rangeMax >= globalMax}
            className="w-11 h-11 rounded-xl bg-neutral-light text-neutral-dark font-black text-xl disabled:opacity-30 active:scale-95 transition-all touch-target flex items-center justify-center select-none"
          >+</button>
        </div>
      </div>

      {disabled && (
        <p className="text-center text-xs text-neutral-dark/40 italic">
          🔒 Locked — not your turn
        </p>
      )}
    </div>
  )
}
