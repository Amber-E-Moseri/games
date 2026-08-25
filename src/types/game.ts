// ─────────────────────────────────────────────
// Core Game Types
// ─────────────────────────────────────────────

export type GameStatus = 'setup' | 'lobby' | 'in_progress' | 'finished'
export type PlayerStatus = 'active' | 'opted_out' | 'eliminated'
export type AssignmentMethod = 'random' | 'host_pick' | 'shuffle'

export interface NumberRange {
  min: number
  max: number
}

export interface Game {
  id: string
  code: string
  host_id: string
  status: GameStatus
  number_range_min: number
  number_range_max: number
  preset_rounds: number | null
  current_round: number
  current_turn_index: number
  created_at: string
  updated_at: string
}

export interface Player {
  id: string
  game_id: string
  name: string
  assigned_number: number
  status: PlayerStatus
  total_points: number
  created_at: string
}

export interface Guess {
  id: string
  game_id: string
  player_id: string
  round: number
  final_guess: number
  distance_from_actual: number
  points_won: number
  created_at: string
}

export interface Turn {
  id: string
  game_id: string
  round: number
  turn_order: number
  player_id: string
  created_at: string
}

// ─────────────────────────────────────────────
// UI / Local State Types
// ─────────────────────────────────────────────

// Per-player local slider state (not persisted to DB during turns)
export interface PlayerGuessRange {
  playerId: string
  min: number
  max: number
  currentGuess: number | null
}

// Round result after scoring
export interface RoundResult {
  round: number
  guesses: GuessWithPlayer[]
  winner: Player | null
  isTie: boolean
}

export interface GuessWithPlayer {
  guess: Guess
  player: Player
}

// Game store state
export interface GameState {
  // Current game data
  game: Game | null
  players: Player[]
  currentRoundGuesses: Guess[]
  myPlayerId: string | null
  myGuessRange: PlayerGuessRange | null

  // UI state
  isLoading: boolean
  error: string | null
  lastRoundResult: RoundResult | null

  // Actions
  setGame: (game: Game | null) => void
  setPlayers: (players: Player[]) => void
  setMyPlayerId: (id: string) => void
  updateMyGuessRange: (range: Partial<PlayerGuessRange>) => void
  setCurrentRoundGuesses: (guesses: Guess[]) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setLastRoundResult: (result: RoundResult | null) => void
  reset: () => void
}
