# File Structure

```
v0-vamo-tracker/
├── app/                          # Next.js App Router pages
│   ├── page.tsx                  # Homepage with task cards, progress grid
│   ├── layout.tsx                # Root layout with AuthProvider, SidebarNav
│   ├── globals.css               # Global styles (Tailwind)
│   ├── diary/
│   │   └── page.tsx              # Daily evidence upload page
│   ├── find-customers/
│   │   └── page.tsx              # Customer discovery (unlocks at day 10)
│   ├── leads/
│   │   └── page.tsx              # CRM table for managing customers
│   └── library/
│       └── page.tsx              # Pinterest-style grid of uploads
├── components/
│   ├── chat-agent.tsx            # AI chat interface
│   ├── countdown-timer.tsx       # 100-day countdown
│   ├── daily-task-card.tsx       # Homepage task card
│   ├── evidence-grid.tsx         # Progress heatmap
│   ├── help-button.tsx           # Tutorial replay button
│   ├── nav.tsx                   # Navigation component
│   ├── onboarding-modal.tsx      # First-time user tutorial
│   ├── pineapple-counter.tsx     # Pineapple credits display
│   ├── reveal-customer-tile.tsx  # Customer reveal mechanic
│   ├── sidebar-nav.tsx           # Left sidebar navigation
│   ├── streak-counter.tsx        # Streak display
│   ├── theme-provider.tsx        # Dark/light theme
│   ├── unlock-customers-card.tsx # Unlock progress card
│   └── ui/                       # shadcn/ui components
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── progress.tsx
│       ├── select.tsx
│       ├── textarea.tsx
│       ├── toast.tsx
│       └── toaster.tsx
├── hooks/
│   ├── use-mobile.tsx            # Mobile detection hook
│   ├── use-mobile.test.tsx       # Tests (vitest)
│   ├── use-toast.ts              # Toast notifications hook
│   ├── useAuth.tsx               # Supabase auth hook/provider
│   └── useAuth.test.tsx          # Tests (vitest)
├── lib/
│   ├── store.ts                  # Zustand state management
│   ├── utils.ts                  # Utility functions (cn)
│   ├── validation.ts             # Form validation utilities
│   ├── validation.test.ts        # Tests (vitest)
│   └── supabase/supabase/
│       ├── client.ts             # Supabase client
│       └── types.ts              # Database types (STALE - from different project)
├── supabase/
│   ├── functions/
│   │   ├── .env                  # Edge function env vars
│   │   └── .env.example
│   └── util/
│       ├── database.ts           # DatabaseService class (Deno)
│       └── time.ts               # Time utilities
├── public/                       # Static assets
├── styles/                       # Additional styles
├── .env                          # Environment variables (gitignored)
├── .env.example                  # Env var template
├── package.json                  # Dependencies (yarn)
├── tsconfig.json                 # TypeScript config
└── CLAUDE.md                     # AI assistant instructions
```

# Critical Issues (Must Fix)

## 1. Broken Import Paths

- fixed

## 2. Wrong Database Types

- fixed

## 3. No Database Tables Created

- fixed

## 4. No Test Infrastructure

## 5. State Management Disconnect

- fixed

# Medium Priority Issues

## 6. Environment Variables

- fixed

## 7. Nested Supabase Directory

- fixed

## 8. Missing lib/types.ts

- fixed

## 9. AuthProvider Placement

- fixed

# Low Priority / Nice to Have

## 10. Type Safety

## 11. Missing ESLint Config

- `lint` script exists but no `.eslintrc` file visible
- May be using Next.js default config

## 12. Duplicate Lock Files

- Both `yarn.lock` and `pnpm-lock.yaml` present
- Should remove pnpm-lock.yaml

# Database Schema Needed

```sql
-- Users (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User preferences and progress
CREATE TABLE public.user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  start_date TIMESTAMPTZ,
  streak INTEGER DEFAULT 0,
  last_commit_date DATE,
  pineapples INTEGER DEFAULT 0,
  reddit_page_unlocked BOOLEAN DEFAULT FALSE,
  find_customers_unlocked BOOLEAN DEFAULT FALSE,
  has_seen_onboarding BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily evidence uploads
CREATE TABLE public.evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('text', 'image', 'link', 'screenshot', 'note')),
  content TEXT NOT NULL,
  date DATE NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leads CRM
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT CHECK (relationship IN ('know-well', 'talked-once', 'dont-know')),
  reason TEXT,
  stage TEXT CHECK (stage IN ('setup-call', 'discovery', 'demo', 'pricing', 'secured', 'did-not-close')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Potential customers (reveal system)
CREATE TABLE public.potential_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  background TEXT,
  reason TEXT,
  is_template BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User reveals (tracks which customers user has revealed)
CREATE TABLE public.user_reveals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.potential_customers(id) ON DELETE CASCADE,
  revealed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, customer_id)
);

-- RLS Policies needed for all tables
```

# Completed Steps (Priority Order)

1. Fix import paths and create proper Supabase client
2. Create correct database types for Vamo
3. Set up Supabase tables
4. Add RLS policies
5. Connect Zustand store to Supabase
6. Fix AuthProvider HTML structure

# TODOs

- Add test infrastructure

# Notes

- Using yarn (not pnpm)
- Need to add environment variables in Vercel for production
- NOT using vitest - tests will be removed or rewritten later

---

# Implementation Plan (In Progress)

## Completed

- [x] Fixed `lib/supabase/client.ts` - proper Next.js env vars
- [x] Fixed `lib/supabase/types.ts` - correct Vamo schema
- [x] Fixed `hooks/useAuth.tsx` - correct import path → magic link auth
- [x] Fixed `app/layout.tsx` - AuthProvider inside body + AuthGuard + AppInitializer
- [x] Removed old nested `lib/supabase/supabase/` directory
- [x] Created migration: `supabase/migrations/20251209071301_create_basic_tables.sql`
- [x] Created `app/auth/page.tsx` - magic link login page
- [x] Created `app/auth/callback/route.ts` - handles magic link redirect
- [x] Created `components/auth-guard.tsx` - route protection (redirects to /auth)
- [x] Created `components/app-initializer.tsx` - connects auth to store
- [x] Created `lib/supabase/db.ts` - full database service layer
- [x] Rewrote `lib/store.ts` - removed localStorage, added Supabase sync
- [x] Updated `components/sidebar-nav.tsx` - shows user email + logout button

## Remaining

- [x] Apply migration to Supabase (run SQL in dashboard or `yarn supabase db push`)
- [x] Test full auth flow end-to-end (user can sign in with magic link)

## Decisions Made

- **Auth**: Email + magic link (passwordless)
- **Offline**: No offline support - always require connection (saves time)
- **Database**: Direct Supabase calls from client (RLS protects data)

## New Files Created

- `app/auth/page.tsx` - Login page with magic link
- `app/auth/callback/route.ts` - OAuth callback handler
- `components/auth-guard.tsx` - Protects routes, redirects unauthenticated users
- `components/app-initializer.tsx` - Initializes store when user logs in
- `lib/supabase/db.ts` - All database operations (CRUD for stats, evidence, leads, reveals)
