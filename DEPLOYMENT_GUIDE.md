# Phase 3: Deployment Guide

## 🚀 Production Deployment to Vercel

### Prerequisites
- [ ] Vercel account (free tier available)
- [ ] GitHub repo with code pushed
- [ ] Supabase project URL and anon key
- [ ] Production environment ready

---

## Step 1: Build Production Bundle

```bash
npm run build
```

**Output:**
```
✓ 78 modules transformed
✓ dist/index.html (0.45 kB)
✓ dist/assets/index-*.css (16.58 kB)
✓ dist/assets/index-*.js (452.34 kB gzip: 124.98 kB)
```

---

## Step 2: Environment Configuration

### Local Development (`.env.local` - git-ignored)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...your-anon-key...
```

### Vercel Production
Add these environment variables in Vercel dashboard:
1. Go to **Settings** → **Environment Variables**
2. Add `VITE_SUPABASE_URL`
3. Add `VITE_SUPABASE_ANON_KEY`

---

## Step 3: Deploy to Vercel

### Option A: Via GitHub (Recommended)

1. **Push to GitHub:**
   ```bash
   git add .
   git commit -m "feat: Number Guessing Game - production ready"
   git push origin main
   ```

2. **Create Vercel Project:**
   - Go to https://vercel.com/new
   - Import your GitHub repo
   - Framework: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Environment Variables: Add Supabase keys

3. **Deploy:**
   - Click "Deploy"
   - Wait for build to complete
   - Your app is now live!

### Option B: Via Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod

# Follow prompts to connect GitHub and add env vars
```

---

## Step 4: Verify Production Deployment

After deployment, test these flows:

### Home Screen
- [ ] Green/yellow theme loads
- [ ] "Host a Game" button visible
- [ ] "Join a Game" button visible

### Host Flow
- [ ] Create game with settings
- [ ] Game code generated
- [ ] Player list updates in real-time

### Join Flow
- [ ] Enter game code
- [ ] Enter player name
- [ ] Successfully join existing game
- [ ] See host and other players

### Game Flow
- [ ] Game starts when host clicks "Start Game"
- [ ] Turn order enforced
- [ ] Slider works on turn
- [ ] Guess submission saves
- [ ] Scores calculated
- [ ] Multiple rounds work
- [ ] Game ends after preset rounds

---

## Step 5: Performance Monitoring

### Vercel Analytics
- Dashboard shows response times
- Error tracking
- Deployment history

### Supabase Monitoring
1. Go to Supabase Dashboard
2. Check **Database** → **Realtime**
3. Monitor active connections
4. Check error logs

---

## Troubleshooting

### Build Fails
```bash
# Clear cache and rebuild
rm -rf node_modules dist
npm install
npm run build
```

### Environment Variables Not Loading
- Verify `VITE_` prefix (required for Vite)
- Redeploy after adding env vars
- Check Vercel logs: Settings → Deployments → Logs

### Supabase Connection Issues
- Verify anon key is correct
- Check CORS settings in Supabase
- Ensure realtime is enabled on tables

### Realtime Updates Not Working
- Verify tables have realtime enabled:
  ```sql
  ALTER PUBLICATION supabase_realtime ADD TABLE games, players, guesses, turns;
  ```
- Check browser console for connection errors

---

## Database Setup (Supabase)

If not already done, run this SQL in Supabase SQL Editor:

```sql
-- Create games table
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  host_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'setup',
  number_range_min INTEGER NOT NULL,
  number_range_max INTEGER NOT NULL,
  preset_rounds INTEGER,
  current_round INTEGER DEFAULT 1,
  current_turn_index INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create players table
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  assigned_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  total_points INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create guesses table
CREATE TABLE guesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  final_guess INTEGER NOT NULL,
  distance_from_actual INTEGER,
  points_won INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create turns table
CREATE TABLE turns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  turn_order INTEGER NOT NULL,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE games, players, guesses, turns;
```

---

## Performance Optimization

### Current Stats
- **HTML**: 0.45 KB
- **CSS**: 4.19 KB (gzip)
- **JS**: 124.98 KB (gzip)
- **Total**: ~130 KB gzip

### Optimization Tips
- Modern browsers cache static assets
- React 18 + Vite tree-shaking reduces bundle
- Tailwind CSS purges unused styles
- Images: Use WebP format where possible

---

## Post-Deployment Checklist

- [ ] App loads at vercel domain
- [ ] Supabase connected (check console)
- [ ] Can create game
- [ ] Can join game
- [ ] Real-time updates work
- [ ] Mobile responsive
- [ ] Green theme applied
- [ ] No console errors
- [ ] Performance acceptable
- [ ] Share link with friends!

---

## Future Enhancements

### Phase 4: Polish
- [ ] Add timeout per turn (auto-advance)
- [ ] Store question history
- [ ] Game history/leaderboards
- [ ] Dark mode toggle
- [ ] Better animations

### Phase 5: Scale
- [ ] User accounts (authentication)
- [ ] Persistent leaderboards
- [ ] Social sharing
- [ ] In-game chat
- [ ] Custom themes

---

## Support

**Issues?**
- Check Vercel logs: https://vercel.com/dashboard
- Check Supabase logs: Supabase Dashboard
- Browser console: F12 → Console tab

**Deployment URL:**
```
https://your-app-name.vercel.app
```

---

**Ready to launch? 🚀**

Your Number Guessing Game is production-ready!
