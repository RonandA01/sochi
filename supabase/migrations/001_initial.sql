-- ============================================================
-- SOCHI – Status of Child's Health Information
-- Supabase Database Migration v1.0
--
-- Run this in your Supabase project:
--   Dashboard → SQL Editor → New Query → paste & Run
-- ============================================================

-- ──────────────────────────────────────────────────────────────
-- 1. LOOKUP TABLES
-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.sex (
  sex_id  SERIAL PRIMARY KEY,
  sex     TEXT NOT NULL CHECK (sex IN ('Male', 'Female'))
);

CREATE TABLE IF NOT EXISTS public.indigenous (
  ind_id     SERIAL PRIMARY KEY,
  indigenous TEXT NOT NULL CHECK (indigenous IN ('YES', 'NO'))
);

-- Seed lookup data
INSERT INTO public.sex (sex)       VALUES ('Male'), ('Female')  ON CONFLICT DO NOTHING;
INSERT INTO public.indigenous (indigenous) VALUES ('YES'), ('NO') ON CONFLICT DO NOTHING;


-- ──────────────────────────────────────────────────────────────
-- 2. PROFILES (extends auth.users)
-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  name        TEXT,
  role        TEXT NOT NULL DEFAULT 'health_worker'
                   CHECK (role IN ('admin', 'health_worker')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    'health_worker'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ──────────────────────────────────────────────────────────────
-- 3. CHILDREN
-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.children (
  child_id                  SERIAL PRIMARY KEY,
  user_id                   UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  zone                      TEXT,
  mothers_name              TEXT,
  childs_name               TEXT NOT NULL,
  sex_id                    INTEGER REFERENCES public.sex (sex_id),
  ind_id                    INTEGER REFERENCES public.indigenous (ind_id),
  birthdate                 DATE,
  actual_date               DATE,
  weight                    DOUBLE PRECISION,
  height                    DOUBLE PRECISION,
  age_in_months             INTEGER,
  weight_status             TEXT CHECK (weight_status IN ('SUW', 'UW', 'N', 'OW')),
  height_status             TEXT CHECK (height_status IN ('SST', 'ST', 'N', 'T')),
  weight_for_length_status  TEXT CHECK (weight_for_length_status IN ('WO', 'N', 'OB')),
  is_archived               BOOLEAN NOT NULL DEFAULT FALSE,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast active/archive queries
CREATE INDEX IF NOT EXISTS idx_children_is_archived ON public.children (is_archived);
CREATE INDEX IF NOT EXISTS idx_children_zone        ON public.children (zone);
CREATE INDEX IF NOT EXISTS idx_children_user_id     ON public.children (user_id);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS children_set_updated_at ON public.children;
CREATE TRIGGER children_set_updated_at
  BEFORE UPDATE ON public.children
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- ──────────────────────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY
-- ──────────────────────────────────────────────────────────────

ALTER TABLE public.profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.children  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sex       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indigenous ENABLE ROW LEVEL SECURITY;

-- Lookup tables: readable by anyone authenticated
CREATE POLICY "Authenticated read sex"
  ON public.sex FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated read indigenous"
  ON public.indigenous FOR SELECT TO authenticated USING (true);

-- Profiles: users see all profiles; only admins can insert/update/delete others
CREATE POLICY "Profiles: authenticated can read all"
  ON public.profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Profiles: user can update own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Profiles: admin full access"
  ON public.profiles FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Children: all authenticated users can read, insert, update
CREATE POLICY "Children: authenticated can read"
  ON public.children FOR SELECT TO authenticated USING (true);

CREATE POLICY "Children: authenticated can insert"
  ON public.children FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Children: authenticated can update"
  ON public.children FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Children: authenticated can delete"
  ON public.children FOR DELETE TO authenticated USING (true);


-- ──────────────────────────────────────────────────────────────
-- 5. SEED – First Admin User
-- ──────────────────────────────────────────────────────────────
--
-- After running this migration, create your first user in
-- Supabase Auth (Dashboard → Authentication → Users → Add user).
-- Then run this to promote them to admin:
--
--   UPDATE public.profiles
--   SET role = 'admin', name = 'Administrator'
--   WHERE id = '<paste-user-uuid-here>';
--
-- ============================================================
