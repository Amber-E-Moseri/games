import { useEffect } from 'react'
import { supabase } from '../services/supabase'
import { useGameStore } from '../store/gameStore'
import type { Game, Player } from '../types/game'
import { getGuessesForRound } from '../services/gameService'

export async function loadSavedSession(): Promise<{ gameId: string | null; playerId: string | null }> {
  const gameId = localStorage.getItem('gameId')
  const playerId = localStorage.getItem('playerId')
  return { gameId, playerId }
}

export function saveSession(gameId: string, playerId: string, gameCode: string): void {
  localStorage.setItem('gameId', gameId)
  localStorage.setItem('playerId', playerId)
  localStorage.setItem('gameCode', gameCode)
}

export function clearSession(): void {
  localStorage.removeItem('gameId')
  localStorage.removeItem('playerId')
  localStorage.removeItem('gameCode')
  localStorage.removeItem('gameHostId')
}

/**
 * Subscribes to Supabase real-time updates for the current game.
 * Keeps Zustand store in sync with database changes.
 */
export function useGameSync(gameId: string | null | undefined) {
  const { setGame, setPlayers, setCurrentRoundGuesses, game } = useGameStore()

  useEffect(() => {
    if (!gameId) return

    let isSubscribed = true
    const channelName = `game:${gameId}`

    // Clean up any existing channel with same name
    const existing = supabase.getChannels().find(ch => ch.topic === channelName)
    if (existing) {
      existing.unsubscribe()
      supabase.removeChannel(existing)
    }

    // Subscribe to game row changes
    const gameChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games', filter: `id=eq.${gameId}` },
        (payload) => {
          if (isSubscribed && (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT')) {
            setGame(payload.new as Game)
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${gameId}` },
        async () => {
          if (!isSubscribed) return
          // Re-fetch all players when any player changes
          const { data } = await supabase
            .from('players')
            .select('*')
            .eq('game_id', gameId)
            .order('created_at', { ascending: true })
          if (data && isSubscribed) setPlayers(data as Player[])
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'guesses', filter: `game_id=eq.${gameId}` },
        async () => {
          if (!isSubscribed) return
          // Re-fetch guesses for current round
          const currentRound = game?.current_round || 1
          const guesses = await getGuessesForRound(gameId, currentRound)
          if (isSubscribed) setCurrentRoundGuesses(guesses)
        }
      )
      .subscribe()

    return () => {
      isSubscribed = false
      gameChannel.unsubscribe()
      supabase.removeChannel(gameChannel)
    }
  }, [gameId]) // eslint-disable-line react-hooks/exhaustive-deps
}

