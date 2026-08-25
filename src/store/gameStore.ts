import { create } from 'zustand'
import type { Game, Player, Guess, GameState, PlayerGuessRange, RoundResult } from '../types/game'

const initialState = {
  game: null as Game | null,
  players: [] as Player[],
  currentRoundGuesses: [] as Guess[],
  myPlayerId: null as string | null,
  myGuessRange: null as PlayerGuessRange | null,
  isLoading: false,
  error: null as string | null,
  lastRoundResult: null as RoundResult | null,
}

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,

  setGame: (game) => {
    set({ game })

    // Initialize guess range when game starts
    if (game && game.status === 'in_progress') {
      const { myPlayerId, myGuessRange } = get()
      if (myPlayerId && !myGuessRange) {
        set({
          myGuessRange: {
            playerId: myPlayerId,
            min: game.number_range_min,
            max: game.number_range_max,
            currentGuess: Math.floor((game.number_range_min + game.number_range_max) / 2),
          },
        })
      }
    }
  },

  setPlayers: (players) => set({ players }),

  setMyPlayerId: (id) => {
    set({ myPlayerId: id })

    // Initialize guess range if game is already in_progress
    const { game } = get()
    if (game && game.status === 'in_progress') {
      set({
        myGuessRange: {
          playerId: id,
          min: game.number_range_min,
          max: game.number_range_max,
          currentGuess: Math.floor((game.number_range_min + game.number_range_max) / 2),
        },
      })
    }
  },

  updateMyGuessRange: (updates) => {
    const current = get().myGuessRange
    if (current) {
      set({ myGuessRange: { ...current, ...updates } })
    }
  },

  setCurrentRoundGuesses: (guesses) => set({ currentRoundGuesses: guesses }),

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  setLastRoundResult: (result) => set({ lastRoundResult: result }),

  reset: () => set(initialState),
}))

// Selector hooks for convenience
export const useMyPlayer = () => {
  const { players, myPlayerId } = useGameStore()
  return players.find(p => p.id === myPlayerId) || null
}

export const useIsHost = () => {
  const { game, myPlayerId } = useGameStore()
  return game?.host_id === myPlayerId
}

export const useCurrentPlayer = () => {
  const { game, players } = useGameStore()
  if (!game) return null
  const activePlayers = players.filter(p => p.status === 'active')
  return activePlayers[game.current_turn_index] || null
}

export const useIsMyTurn = () => {
  const myPlayer = useMyPlayer()
  const currentPlayer = useCurrentPlayer()
  return myPlayer?.id === currentPlayer?.id
}

export const useActivePlayers = () => {
  const { players } = useGameStore()
  return players.filter(p => p.status === 'active')
}
