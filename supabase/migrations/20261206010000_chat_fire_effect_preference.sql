-- ====================================================================
-- AFFORD: PER-USER & PER-CONVERSATION FIRE EFFECT TOGGLE MIGRATION
-- Safe & incremental. Does not drop, alter, or delete existing data.
-- ====================================================================

ALTER TABLE public.conversation_members
  ADD COLUMN IF NOT EXISTS fire_effect_enabled BOOLEAN NOT NULL DEFAULT true;

DROP POLICY IF EXISTS "Users can update own conversation membership" ON public.conversation_members;
CREATE POLICY "Users can update own conversation membership"
  ON public.conversation_members FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
