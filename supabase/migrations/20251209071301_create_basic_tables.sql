-- Vamo Database Schema
-- Creates tables for user stats, evidence tracking, leads CRM, and customer reveal system

-- Note: Using gen_random_uuid() which is built into PostgreSQL 13+ and available in Supabase
-- No need for uuid-ossp extension

-- ============================================================================
-- PROFILES TABLE
-- Extends Supabase auth.users with additional profile data
-- ============================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================================
-- USER_STATS TABLE
-- Tracks user progress: streaks, pineapples, unlocks, onboarding status
-- ============================================================================
CREATE TABLE public.user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  start_date TIMESTAMPTZ,
  streak INTEGER DEFAULT 0 NOT NULL,
  last_commit_date DATE,
  pineapples INTEGER DEFAULT 0 NOT NULL,
  reddit_page_unlocked BOOLEAN DEFAULT FALSE NOT NULL,
  find_customers_unlocked BOOLEAN DEFAULT FALSE NOT NULL,
  has_seen_onboarding BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================================
-- EVIDENCE TABLE
-- Daily evidence uploads (screenshots, notes, links, etc.)
-- ============================================================================
CREATE TABLE public.evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('text', 'image', 'link', 'screenshot', 'note')),
  content TEXT NOT NULL,
  date DATE NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================================
-- LEADS TABLE
-- CRM for tracking potential customers through sales pipeline
-- ============================================================================
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL CHECK (relationship IN ('know-well', 'talked-once', 'dont-know')),
  reason TEXT,
  stage TEXT NOT NULL CHECK (stage IN ('setup-call', 'discovery', 'demo', 'pricing', 'secured', 'did-not-close')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================================
-- POTENTIAL_CUSTOMERS TABLE
-- Template customers that can be revealed using pineapple credits
-- ============================================================================
CREATE TABLE public.potential_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  background TEXT,
  reason TEXT,
  is_template BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================================
-- USER_REVEALS TABLE
-- Tracks which potential customers a user has revealed
-- ============================================================================
CREATE TABLE public.user_reveals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  customer_id UUID REFERENCES public.potential_customers(id) ON DELETE CASCADE NOT NULL,
  revealed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, customer_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX idx_evidence_user_id ON public.evidence(user_id);
CREATE INDEX idx_evidence_date ON public.evidence(date);
CREATE INDEX idx_leads_user_id ON public.leads(user_id);
CREATE INDEX idx_leads_stage ON public.leads(stage);
CREATE INDEX idx_user_reveals_user_id ON public.user_reveals(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.potential_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reveals ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only access their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- User Stats: users can only access their own stats
CREATE POLICY "Users can view own stats" ON public.user_stats
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own stats" ON public.user_stats
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own stats" ON public.user_stats
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Evidence: users can only access their own evidence
CREATE POLICY "Users can view own evidence" ON public.evidence
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own evidence" ON public.evidence
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own evidence" ON public.evidence
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own evidence" ON public.evidence
  FOR DELETE USING (auth.uid() = user_id);

-- Leads: users can only access their own leads
CREATE POLICY "Users can view own leads" ON public.leads
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own leads" ON public.leads
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own leads" ON public.leads
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own leads" ON public.leads
  FOR DELETE USING (auth.uid() = user_id);

-- Potential Customers: all authenticated users can view (templates are shared)
CREATE POLICY "Authenticated users can view potential customers" ON public.potential_customers
  FOR SELECT TO authenticated USING (true);

-- User Reveals: users can only access their own reveals
CREATE POLICY "Users can view own reveals" ON public.user_reveals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reveals" ON public.user_reveals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_user_stats_updated_at
  BEFORE UPDATE ON public.user_stats
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Function to create profile and user_stats on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);

  INSERT INTO public.user_stats (user_id, start_date)
  VALUES (NEW.id, NOW());

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- SEED DATA: Template Potential Customers
-- ============================================================================
INSERT INTO public.potential_customers (name, background, reason, is_template) VALUES
  ('Example Potential Customer', 'Product Manager at TechCorp', 'Has expressed interest in productivity tools and manages a team of 15', true);
