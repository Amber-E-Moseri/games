import { supabase } from './supabase'
import type { Game, Player, Guess, Turn, AssignmentMethod } from '../types/game'
import {
  generateGameCode,
  assignNumbersRandom,
  assignNumbersShuffle,
  calculateDistance,
  getWinnersOfRound,
  checkGameEnd,
  getNextTurnIndex,
} from '../utils/gameLogic'

// ─────────────────────────────────────────────
// Game CRUD
// ─────────────────────────────────────────────

export async function createGame(
  numberRangeMin: number,
  numberRangeMax: number,
  presetRounds: number | null
): Promise<{ game: Game; hostId: string }> {
  const code = generateGameCode()
  const hostId = crypto.randomUUID()

  const { data, error } = await supabase
    .from('games')
    .insert({
      code,
      host_id: hostId,
      status: 'setup',
      number_range_min: numberRangeMin,
      number_range_max: numberRangeMax,
      preset_rounds: presetRounds,
      current_round: 1,
      current_turn_index: 0,
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to create game: ${error.message}`)

  sessionStorage.setItem('gameHostId', hostId)
  sessionStorage.setItem('gameId', data.id)
  sessionStorage.setItem('gameCode', code)

  return { game: data as Game, hostId }
}

export async function setGameHost(gameId: string, hostPlayerId: string): Promise<Game> {
  const { data, error } = await supabase
    .from('games')
    .update({ host_id: hostPlayerId })
    .eq('id', gameId)
    .select()
    .single()

  if (error) throw new Error(`Failed to set game host: ${error.message}`)

  sessionStorage.setItem('gameHostId', hostPlayerId)
  return data as Game
}

export async function getGameByCode(code: string): Promise<Game | null> {
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('code', code.toUpperCase())
    .single()

  if (error) return null
  return data as Game
}

export async function getGame(gameId: string): Promise<Game | null> {
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('id', gameId)
    .single()

  if (error) return null
  return data as Game
}

export async function updateGameStatus(
  gameId: string,
  status: Game['status'],
  extra?: Partial<Game>
): Promise<void> {
  const { error } = await supabase
    .from('games')
    .update({ status, updated_at: new Date().toISOString(), ...extra })
    .eq('id', gameId)

  if (error) throw new Error(`Failed to update game: ${error.message}`)
}

// ─────────────────────────────────────────────
// Player Management
// ─────────────────────────────────────────────

export async function joinGame(
  gameCode: string,
  playerName: string
): Promise<{ game: Game; player: Player }> {
  const game = await getGameByCode(gameCode)
  if (!game) throw new Error('Game not found. Check the code and try again.')
  if (game.status === 'finished') throw new Error('This game has already ended.')
  if (game.status === 'in_progress') throw new Error('This game has already started.')

  const existingPlayers = await getPlayers(game.id)
  if (existingPlayers.some(p => p.name.toLowerCase() === playerName.toLowerCase())) {
    throw new Error('Name already taken. Choose another.')
  }

  const { data, error } = await supabase
    .from('players')
    .insert({
      game_id: game.id,
      name: playerName,
      assigned_number: 0, // Placeholder; set during number assignment
      status: 'active',
      total_points: 0,
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to join game: ${error.message}`)

  sessionStorage.setItem('gameId', game.id)
  sessionStorage.setItem('playerId', data.id)
  sessionStorage.setItem('gameCode', gameCode)

  return { game, player: data as Player }
}

export async function getPlayers(gameId: string): Promise<Player[]> {
  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('game_id', gameId)
    .order('created_at', { ascending: true })

  if (error) throw new Error(`Failed to fetch players: ${error.message}`)
  return (data || []) as Player[]
}

// ─────────────────────────────────────────────
// Number Assignment
// ─────────────────────────────────────────────

export async function assignNumbers(
  gameId: string,
  players: Player[],
  method: AssignmentMethod,
  hostOverrides?: Record<string, number>
): Promise<void> {
  const game = await getGame(gameId)
  if (!game) throw new Error('Game not found')

  const playerIds = players.map(p => p.id)
  let assignments: Record<string, number> = {}

  if (method === 'random') {
    assignments = assignNumbersRandom(playerIds, game.number_range_min, game.number_range_max)
  } else if (method === 'host_pick') {
    assignments = hostOverrides || assignNumbersRandom(playerIds, game.number_range_min, game.number_range_max)
  } else if (method === 'shuffle') {
    const submissions = Object.values(hostOverrides || {})
    assignments = assignNumbersShuffle(playerIds, submissions)
  }

  // Update each player with their assigned number
  for (const [playerId, assignedNumber] of Object.entries(assignments)) {
    const { error } = await supabase
      .from('players')
      .update({ assigned_number: assignedNumber })
      .eq('id', playerId)

    if (error) throw new Error(`Failed to assign number: ${error.message}`)
  }
}

// ─────────────────────────────────────────────
// Game Flow
// ─────────────────────────────────────────────

export async function startGame(
  gameId: string,
  players: Player[],
  assignmentMethod: AssignmentMethod,
  hostOverrides?: Record<string, number>
): Promise<void> {
  await assignNumbers(gameId, players, assignmentMethod, hostOverrides)

  // Set game status to 'in_progress' and initialize turn
  await updateGameStatus(gameId, 'in_progress', {
    current_round: 1,
    current_turn_index: 0,
  } as any)
}

export async function recordTurn(
  gameId: string,
  round: number,
  playerId: string,
  turnOrder: number
): Promise<Turn> {
  const { data, error } = await supabase
    .from('turns')
    .insert({
      game_id: gameId,
      round,
      turn_order: turnOrder,
      player_id: playerId,
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to record turn: ${error.message}`)
  return (data || {}) as Turn
}

export async function advanceTurn(gameId: string, players: Player[]): Promise<void> {
  const game = await getGame(gameId)
  if (!game) throw new Error('Game not found')

  const activePlayers = players.filter(p => p.status === 'active')
  const nextTurnIndex = getNextTurnIndex(activePlayers, game.current_turn_index)

  await updateGameStatus(gameId, 'in_progress', {
    current_turn_index: nextTurnIndex,
  } as any)
}

// ─────────────────────────────────────────────
// Guesses & Scoring
// ─────────────────────────────────────────────

export async function submitGuess(
  gameId: string,
  playerId: string,
  round: number,
  finalGuess: number
): Promise<Guess> {
  const { data, error } = await supabase
    .from('guesses')
    .insert({
      game_id: gameId,
      player_id: playerId,
      round,
      final_guess: finalGuess,
      distance_from_actual: 0, // Will be calculated during scoring
      points_won: 0, // Will be set during scoring
    })
    .select()
    .single()

  if (error) throw new Error(`Failed to submit guess: ${error.message}`)
  return data as Guess
}

export async function getGuessesForRound(gameId: string, round: number): Promise<Guess[]> {
  const { data, error } = await supabase
    .from('guesses')
    .select('*')
    .eq('game_id', gameId)
    .eq('round', round)

  if (error) throw new Error(`Failed to fetch guesses: ${error.message}`)
  return (data || []) as Guess[]
}

export async function scoreRound(
  _gameId: string,
  _round: number,
  players: Player[],
  guesses: Guess[],
  actualNumbers: Record<string, number>
): Promise<void> {
  // Calculate distances
  const winners = getWinnersOfRound(guesses, actualNumbers)

  // Update guesses with distances and points
  for (const guess of guesses) {
    const isWinner = winners.some(w => w.winnerId === guess.player_id)

    const { error } = await supabase
      .from('guesses')
      .update({
        distance_from_actual: calculateDistance(
          actualNumbers[guess.player_id],
          guess.final_guess
        ),
        points_won: isWinner ? 1 : 0,
      })
      .eq('id', guess.id)

    if (error) throw new Error(`Failed to update guess: ${error.message}`)

    // Update player points if winner
    if (isWinner) {
      const player = players.find(p => p.id === guess.player_id)
      if (player) {
        const { error: updateError } = await supabase
          .from('players')
          .update({ total_points: player.total_points + 1 })
          .eq('id', guess.player_id)

        if (updateError) throw new Error(`Failed to update player points: ${updateError.message}`)
      }
    }
  }
}

export async function advanceToNextRound(gameId: string, players: Player[]): Promise<void> {
  const game = await getGame(gameId)
  if (!game) throw new Error('Game not found')

  const nextRound = game.current_round + 1
  const isGameEnd = checkGameEnd(
    { ...game, current_round: nextRound } as Game,
    players.filter(p => p.status === 'active')
  )

  if (isGameEnd) {
    await updateGameStatus(gameId, 'finished', { current_round: nextRound } as any)
  } else {
    await updateGameStatus(gameId, 'in_progress', {
      current_round: nextRound,
      current_turn_index: 0,
    } as any)
  }
}

export async function handleOptOut(
  gameId: string,
  playerId: string,
  finalGuess: number,
  round: number,
  _actualNumber: number,
  allPlayers: Player[]
): Promise<void> {
  // Submit guess for opted-out player
  await submitGuess(gameId, playerId, round, finalGuess)

  // Get all guesses for this round (including the one we just added)
  const roundGuesses = await getGuessesForRound(gameId, round)

  // Build actual numbers map
  const actualNumbers: Record<string, number> = {}
  for (const p of allPlayers) {
    actualNumbers[p.id] = p.assigned_number
  }

  const winners = getWinnersOfRound(roundGuesses, actualNumbers)
  const isClosest = winners.some(w => w.winnerId === playerId)

  // Award point if closest, then eliminate
  if (isClosest) {
    const player = allPlayers.find(p => p.id === playerId)
    if (player) {
      await supabase
        .from('players')
        .update({ total_points: player.total_points + 1, status: 'eliminated' })
        .eq('id', playerId)
    }
  } else {
    // Just eliminate if not closest
    await supabase
      .from('players')
      .update({ status: 'eliminated' })
      .eq('id', playerId)
  }
}

export async function getTurnsForRound(gameId: string, round: number): Promise<Turn[]> {
  const { data, error } = await supabase
    .from('turns')
    .select('*')
    .eq('game_id', gameId)
    .eq('round', round)

  if (error) throw new Error(`Failed to fetch turns: ${error.message}`)
  return (data || []) as Turn[]
}

export async function endGame(gameId: string): Promise<void> {
  await updateGameStatus(gameId, 'finished')
}
