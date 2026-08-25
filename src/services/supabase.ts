import { createClient } from '@supabase/supabase-js'
import type { Game, Player, Guess, Turn } from '../types/game'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '⚠️  Supabase environment variables are missing!\n' +
    'Create a .env.local file with:\n' +
    '  VITE_SUPABASE_URL=...\n' +
    '  VITE_SUPABASE_ANON_KEY=...\n' +
    'See .env.example for details.'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)

// Type-safe table references
export type Tables = {
  games: Game
  players: Player
  guesses: Guess
  turns: Turn
}
