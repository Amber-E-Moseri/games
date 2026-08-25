import type { Player, Guess, Game } from '../types/game'

// ─────────────────────────────────────────────
// Game Code Generation
// ─────────────────────────────────────────────

export function generateGameCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // No I, O, 0, 1 (ambiguous)
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

// ─────────────────────────────────────────────
// Number Assignment
// ─────────────────────────────────────────────

export function assignNumbersRandom(
  playerIds: string[],
  min: number,
  max: number
): Record<string, number> {
  const result: Record<string, number> = {}
  const range = max - min + 1
  const used = new Set<number>()

  for (const id of playerIds) {
    let num: number
    if (used.size < range) {
      do {
        num = Math.floor(Math.random() * range) + min
      } while (used.has(num))
    } else {
      num = Math.floor(Math.random() * range) + min
    }
    used.add(num)
    result[id] = num
  }
  return result
}

export function assignNumbersShuffle(
  playerIds: string[],
  submissions: number[]
): Record<string, number> {
  const result: Record<string, number> = {}
  const submitted = [...submissions].sort(() => Math.random() - 0.5)

  for (let i = 0; i < playerIds.length; i++) {
    result[playerIds[i]] = submitted[i % submitted.length]
  }
  return result
}

// ─────────────────────────────────────────────
// Distance & Scoring
// ─────────────────────────────────────────────

export function calculateDistance(actual: number, guess: number): number {
  return Math.abs(actual - guess)
}

export function getWinnersOfRound(
  guesses: Guess[],
  actualNumbers: Record<string, number>
): { winnerId: string; distance: number }[] {
  const distances: Record<string, number> = {}

  for (const g of guesses) {
    const actual = actualNumbers[g.player_id]
    if (actual !== undefined) {
      distances[g.player_id] = calculateDistance(actual, g.final_guess)
    }
  }

  if (Object.keys(distances).length === 0) return []

  const minDist = Math.min(...Object.values(distances))
  return Object.entries(distances)
    .filter(([, dist]) => dist === minDist)
    .map(([id, dist]) => ({ winnerId: id, distance: dist }))
}

// ─────────────────────────────────────────────
// Turn Order & Game Flow
// ─────────────────────────────────────────────

export function getNextTurnIndex(
  activePlayers: Player[],
  currentIndex: number
): number {
  if (activePlayers.length === 0) return 0

  const nextIdx = (currentIndex + 1) % activePlayers.length
  return nextIdx
}

export function isRoundComplete(
  game: Game,
  activePlayers: Player[],
  guesses: Guess[]
): boolean {
  // Round is complete when all active players have submitted guesses
  const guessCount = guesses.filter(g => g.round === game.current_round).length
  return guessCount === activePlayers.length
}

export function checkGameEnd(
  game: Game,
  activePlayers: Player[]
): boolean {
  // Game ends if only 1 active player left, all eliminated, or preset rounds reached
  if (activePlayers.length <= 1) return true
  if (game.preset_rounds && game.current_round > game.preset_rounds) return true
  return false
}

// ─────────────────────────────────────────────
// Player Status Management
// ─────────────────────────────────────────────

export function determineOptOutOutcome(
  playerId: string,
  guess: number,
  actualNumber: number,
  winners: { winnerId: string; distance: number }[]
): { isClosest: boolean; distance: number } {
  const distance = calculateDistance(actualNumber, guess)
  const isClosest = winners.some(w => w.winnerId === playerId && w.distance === distance)
  return { isClosest, distance }
}

export function clampToRange(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function isValidGuess(guess: number, min: number, max: number): boolean {
  return guess >= min && guess <= max && Number.isInteger(guess)
}

// ─────────────────────────────────────────────
// Round Results
// ─────────────────────────────────────────────

export function getOverallWinner(players: Player[]): Player | null {
  if (players.length === 0) return null
  return players.reduce((max, p) => (p.total_points > max.total_points ? p : max))
}
