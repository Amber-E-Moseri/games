# 🎯 Number Guessing Game

A real-time multiplayer party game built with React 18, TypeScript, Vite, Tailwind CSS, and Supabase. Play over Zoom, in person, or with anyone online!

## Quick Start

### 1. Set Up Supabase Schema

Go to your Supabase project dashboard → **SQL Editor** → **New Query**, paste the contents of `supabase-schema.sql`, and run it.

This creates the game database tables and enables real-time subscriptions.

### 2. Start the Dev Server

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

### 3. Create or Join a Game

- **Host a Game**: Click "Host a Game", enter your name, set the number range and rounds, choose number assignment method (Random/Host Pick/Shuffle)
- **Join a Game**: Click "Join a Game", enter the game code and your name

## How to Play

1. **Host creates a game** → Generates a shareable game code (e.g., `A7B2KP`)
2. **Players join** with code + name → Appear in the player list in real-time
3. **Host assigns numbers** (each player gets a secret number in the range)
4. **Host starts the game** → Players see all numbers except their own
5. **Players take turns** asking questions to narrow down their guess
6. **Submit final guess** for the round
7. **Score is calculated** → Closest guess wins 1 point
8. **Next round** or **opt out**: Continue or leave (if opted out and closest, you still win!)
9. **Game ends** when rounds complete or only 1 active player remains
10. **Winner announced** → See final scores and rankings

## Tech Stack

- React 18 + TypeScript
- Vite (build)
- Tailwind CSS v3
- Zustand (state)
- Supabase (backend + real-time)

## Environment Variables

Create `.env.local` with:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

## Scripts

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
```

## Features (MVP)

✅ Host creates game with custom settings
✅ Light auth (nickname + game code)
✅ Real-time multiplayer sync via Supabase
✅ Turn-based gameplay
✅ Manual slider to narrow guess range
✅ End-of-round scoring
✅ Opt-out mid-game with win check
✅ Fully responsive (mobile, tablet, desktop)
✅ Green/Yellow premium color theme
✅ Zero TypeScript errors
✅ Production-ready code

## Color Theme

Updated to modern green/yellow palette:
- **Primary**: Emerald Green (#059669)
- **Secondary**: Lime Green (#84cc16)
- **Accent**: Light Amber (#FFE082)
- **Background**: Light Green (#f0fdf4)

## Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for:
- Deploying to Vercel
- Supabase setup checklist
- Environment configuration
- Performance optimization

## 🚀 Deploy to Vercel

```bash
# 1. Push to GitHub
git push origin main

# 2. Go to vercel.com/new → Import repo → Add env vars → Deploy
```

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed steps.

## 📄 License

MIT - Build with it, modify it, share it!

---

Made with ❤️ for family game nights. Enjoy! 🎉
# games
