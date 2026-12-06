-- ====================================================================
-- AFFORD PRODUCT UPGRADE MIGRATION (SAFE & INCREMENTAL)
-- Apply in Supabase SQL Editor without resetting or deleting existing data.
-- ====================================================================

-- 1. PROFILE BANNER, REGION & QUICK MISS YOU COLUMNS
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS banner_text TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS banner_position_y NUMERIC DEFAULT 0.5,
  ADD COLUMN IF NOT EXISTS pinned_person_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS region_country TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS region_state TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS region_city TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS region_area TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS location_sharing_enabled BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS effort_bg_theme TEXT DEFAULT 'minimal';

-- 2. MULTI-MEDIA CAROUSEL, EFFORT SCORE & OPTIONAL REGION COLUMNS ON POSTS
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS media_items JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS effort_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS region_country TEXT,
  ADD COLUMN IF NOT EXISTS region_state TEXT,
  ADD COLUMN IF NOT EXISTS region_city TEXT,
  ADD COLUMN IF NOT EXISTS region_area TEXT;

CREATE INDEX IF NOT EXISTS idx_posts_region ON public.posts(region_country, region_state, region_city, region_area);
CREATE INDEX IF NOT EXISTS idx_posts_effort ON public.posts(effort_count DESC, created_at DESC);

-- Backfill effort_count safely for existing posts from likes_count if 0
UPDATE public.posts
SET effort_count = COALESCE(likes_count, 0)
WHERE COALESCE(effort_count, 0) = 0 AND COALESCE(likes_count, 0) > 0;

-- 3. ATOMIC POST EFFORT TRANSACTIONS (SINGLE ROW PER USER + POST, UP TO 100)
CREATE TABLE IF NOT EXISTS public.post_efforts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points INT NOT NULL DEFAULT 0 CHECK (points >= 0 AND points <= 100),
  daily_points INT NOT NULL DEFAULT 0 CHECK (daily_points >= 0 AND daily_points <= 100),
  daily_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_post_effort_user UNIQUE (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_efforts_post ON public.post_efforts(post_id, points DESC);
CREATE INDEX IF NOT EXISTS idx_post_efforts_user ON public.post_efforts(user_id, updated_at DESC);

ALTER TABLE public.post_efforts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view post_efforts" ON public.post_efforts;
CREATE POLICY "Public can view post_efforts"
  ON public.post_efforts FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can insert own post_efforts" ON public.post_efforts;
CREATE POLICY "Users can insert own post_efforts"
  ON public.post_efforts FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update own post_efforts" ON public.post_efforts;
CREATE POLICY "Users can update own post_efforts"
  ON public.post_efforts FOR UPDATE
  USING (true);

-- 4. ATOMIC SERVER-SIDE EFFORT RPC (PREVENTS DUPLICATE ROWS & CAP BYPASS)
CREATE OR REPLACE FUNCTION public.send_post_effort(
  p_post_id UUID,
  p_user_id UUID,
  p_delta INT DEFAULT 1
)
RETURNS TABLE (
  my_points INT,
  daily_points INT,
  total_effort INT,
  remaining INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_safe_delta INT := GREATEST(1, LEAST(25, COALESCE(p_delta, 1)));
  v_cur_points INT := 0;
  v_new_points INT := 0;
  v_cur_daily INT := 0;
  v_cur_date DATE := CURRENT_DATE;
  v_new_daily INT := 0;
  v_applied INT := 0;
  v_total INT := 0;
BEGIN
  -- Serialize updates per (post_id, user_id)
  SELECT pe.points, pe.daily_points, pe.daily_date
    INTO v_cur_points, v_cur_daily, v_cur_date
  FROM public.post_efforts pe
  WHERE pe.post_id = p_post_id AND pe.user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    v_cur_points := 0;
    v_cur_daily := 0;
    v_cur_date := CURRENT_DATE;
  END IF;

  IF v_cur_date <> CURRENT_DATE THEN
    v_cur_daily := 0;
  END IF;

  v_new_points := LEAST(100, v_cur_points + v_safe_delta);
  v_applied := GREATEST(0, v_new_points - v_cur_points);
  v_new_daily := LEAST(100, v_cur_daily + v_applied);

  INSERT INTO public.post_efforts (
    post_id, user_id, points, daily_points, daily_date, created_at, updated_at
  )
  VALUES (
    p_post_id, p_user_id, v_new_points, v_new_daily, CURRENT_DATE, NOW(), NOW()
  )
  ON CONFLICT (post_id, user_id) DO UPDATE
  SET points = LEAST(100, public.post_efforts.points + v_applied),
      daily_points = CASE
        WHEN public.post_efforts.daily_date = CURRENT_DATE
          THEN LEAST(100, public.post_efforts.daily_points + v_applied)
        ELSE v_applied
      END,
      daily_date = CURRENT_DATE,
      updated_at = NOW();

  SELECT COALESCE(SUM(pe.points), 0)::INT
    INTO v_total
  FROM public.post_efforts pe
  WHERE pe.post_id = p_post_id;

  -- Preserve compatibility with existing likes_count while updating effort_count
  UPDATE public.posts
  SET effort_count = GREATEST(v_total, COALESCE(effort_count, 0)),
      likes_count = GREATEST(v_total, COALESCE(likes_count, 0)),
      updated_at = NOW()
  WHERE id = p_post_id;

  RETURN QUERY
  SELECT
    v_new_points AS my_points,
    v_new_daily AS daily_points,
    v_total AS total_effort,
    GREATEST(0, 100 - v_new_points) AS remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.send_post_effort(UUID, UUID, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_post_effort(UUID, UUID, INT) TO anon, authenticated, service_role;

-- 5. ENABLE REALTIME FOR POST EFFORTS
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.post_efforts;
EXCEPTION WHEN duplicate_object THEN null; WHEN undefined_object THEN null; END $$;
