-- 10. letters
CREATE TABLE public.letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  letter_type text NOT NULL CHECK (letter_type IN ('reflection', 'time_capsule')),
  unlock_at timestamptz,
  unlock_chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  visibility text NOT NULL DEFAULT 'owner_only' CHECK (visibility IN ('shared', 'owner_only')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT letters_time_capsule_unlock_check CHECK (
    letter_type = 'reflection' OR unlock_at IS NOT NULL OR unlock_chapter_id IS NOT NULL
  )
);

CREATE INDEX letters_unlock_at_idx ON public.letters (unlock_at);

-- Server-side unlock check using PostgreSQL now() and active chapter progression
CREATE OR REPLACE FUNCTION public.is_letter_unlocked(
  p_letter_type text,
  p_unlock_at timestamptz,
  p_unlock_chapter_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p_letter_type = 'reflection'
    OR (p_unlock_at IS NOT NULL AND p_unlock_at <= now())
    OR (
      p_unlock_chapter_id IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.couple_settings cs
        JOIN public.chapters active_c ON active_c.id = cs.active_chapter_id
        JOIN public.chapters target_c ON target_c.id = p_unlock_chapter_id
        WHERE active_c.id = target_c.id
           OR active_c.sort_order > target_c.sort_order
      )
    );
$$;

-- Metadata-only RPC for sealed shared time-capsule letters (never returns body)
CREATE OR REPLACE FUNCTION public.get_sealed_letters_metadata()
RETURNS TABLE (
  id uuid,
  title text,
  letter_type text,
  unlock_at timestamptz,
  unlock_chapter_id uuid,
  visibility text,
  created_by uuid,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    l.id,
    l.title,
    l.letter_type,
    l.unlock_at,
    l.unlock_chapter_id,
    l.visibility,
    l.created_by,
    l.created_at
  FROM public.letters l
  WHERE public.is_couple_member()
    AND l.visibility = 'shared'
    AND l.letter_type = 'time_capsule'
    AND NOT public.is_letter_unlocked(l.letter_type, l.unlock_at, l.unlock_chapter_id)
  ORDER BY l.unlock_at ASC NULLS LAST, l.created_at DESC;
$$;

-- 11. bucket_items
CREATE TABLE public.bucket_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (
    category IN ('travel', 'food', 'experience', 'before_wedding', 'other')
  ),
  description text,
  target_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  completed_at date,
  completed_memory_id uuid REFERENCES public.memories(id) ON DELETE SET NULL,
  visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX bucket_items_status_idx ON public.bucket_items (status, target_date);

-- Triggers
CREATE TRIGGER trg_letters_updated_at
  BEFORE UPDATE ON public.letters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_bucket_items_updated_at
  BEFORE UPDATE ON public.bucket_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bucket_items ENABLE ROW LEVEL SECURITY;

-- Policies: letters
CREATE POLICY "letters_select" ON public.letters
  FOR SELECT USING (
    public.is_couple_owner()
    OR (
      public.is_couple_member()
      AND visibility = 'shared'
      AND (
        created_by = auth.uid()
        OR public.is_letter_unlocked(letter_type, unlock_at, unlock_chapter_id)
      )
    )
  );
CREATE POLICY "letters_insert" ON public.letters
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND (
      public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
    )
  );
CREATE POLICY "letters_update" ON public.letters
  FOR UPDATE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  ) WITH CHECK (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );
CREATE POLICY "letters_delete" ON public.letters
  FOR DELETE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );

-- Policies: bucket_items
CREATE POLICY "bucket_items_select" ON public.bucket_items
  FOR SELECT USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "bucket_items_insert" ON public.bucket_items
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND (
      public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
    )
  );
CREATE POLICY "bucket_items_update" ON public.bucket_items
  FOR UPDATE USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  ) WITH CHECK (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "bucket_items_delete" ON public.bucket_items
  FOR DELETE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.letters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bucket_items TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_letter_unlocked(text, timestamptz, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_sealed_letters_metadata() TO authenticated;
