-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Updated-at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. couple_members
CREATE TABLE public.couple_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'partner')),
  display_name text NOT NULL,
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX couple_members_single_owner_idx
  ON public.couple_members (role)
  WHERE role = 'owner';

-- Role helper functions (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.current_couple_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.couple_members WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_couple_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.couple_members WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_couple_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.couple_members WHERE user_id = auth.uid() AND role = 'owner'
  );
$$;

-- 2. chapters
CREATE TABLE public.chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage text NOT NULL CHECK (stage IN ('getting_to_know', 'dating', 'engaged', 'married', 'custom')),
  title text NOT NULL,
  subtitle text,
  start_date date NOT NULL,
  end_date date,
  cover_media_path text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. couple_settings
CREATE TABLE public.couple_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_title text NOT NULL DEFAULT 'Hành trình của chúng mình',
  met_date date,
  dating_start_date date,
  engaged_date date,
  married_date date,
  partner_birthday date,
  active_chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. milestones
CREATE TABLE public.milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  title text NOT NULL,
  event_date date NOT NULL,
  description text,
  is_annual_recurring boolean NOT NULL DEFAULT false,
  visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. memories
CREATE TABLE public.memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  title text NOT NULL,
  content text NOT NULL,
  happened_at timestamptz NOT NULL,
  location_name text,
  latitude double precision,
  longitude double precision,
  mood text,
  tags text[] NOT NULL DEFAULT '{}',
  visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX memories_happened_at_idx ON public.memories (happened_at DESC);
CREATE INDEX memories_chapter_idx ON public.memories (chapter_id);

-- 6. memory_media
CREATE TABLE public.memory_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id uuid NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video_link')),
  storage_path text,
  external_url text,
  caption text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT memory_media_payload_check CHECK (
    (media_type = 'image' AND storage_path IS NOT NULL) OR
    (media_type = 'video_link' AND external_url IS NOT NULL)
  )
);

CREATE INDEX memory_media_memory_idx ON public.memory_media (memory_id, sort_order);

-- Triggers
CREATE TRIGGER trg_couple_members_updated_at BEFORE UPDATE ON public.couple_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_chapters_updated_at BEFORE UPDATE ON public.chapters FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_couple_settings_updated_at BEFORE UPDATE ON public.couple_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_milestones_updated_at BEFORE UPDATE ON public.milestones FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_memories_updated_at BEFORE UPDATE ON public.memories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_memory_media_updated_at BEFORE UPDATE ON public.memory_media FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_media ENABLE ROW LEVEL SECURITY;

-- Policies: couple_members
CREATE POLICY "couple_members_select" ON public.couple_members
  FOR SELECT USING (public.is_couple_member());
CREATE POLICY "couple_members_update_self" ON public.couple_members
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND role = public.current_couple_role());

-- Policies: chapters (both members read; owner manages)
CREATE POLICY "chapters_select" ON public.chapters
  FOR SELECT USING (public.is_couple_member());
CREATE POLICY "chapters_owner_write" ON public.chapters
  FOR ALL USING (public.is_couple_owner()) WITH CHECK (public.is_couple_owner());

-- Policies: couple_settings
CREATE POLICY "couple_settings_select" ON public.couple_settings
  FOR SELECT USING (public.is_couple_member());
CREATE POLICY "couple_settings_owner_write" ON public.couple_settings
  FOR ALL USING (public.is_couple_owner()) WITH CHECK (public.is_couple_owner());

-- Policies: milestones
CREATE POLICY "milestones_select" ON public.milestones
  FOR SELECT USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "milestones_insert" ON public.milestones
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND (
      public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
    )
  );
CREATE POLICY "milestones_update" ON public.milestones
  FOR UPDATE USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  ) WITH CHECK (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );
CREATE POLICY "milestones_delete" ON public.milestones
  FOR DELETE USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );

-- Policies: memories
CREATE POLICY "memories_select" ON public.memories
  FOR SELECT USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "memories_insert" ON public.memories
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND (
      public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
    )
  );
CREATE POLICY "memories_update" ON public.memories
  FOR UPDATE USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  ) WITH CHECK (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );
CREATE POLICY "memories_delete" ON public.memories
  FOR DELETE USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );

-- Policies: memory_media (inherits access from parent memory)
CREATE POLICY "memory_media_select" ON public.memory_media
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      WHERE m.id = memory_id
        AND (public.is_couple_owner() OR (public.is_couple_member() AND m.visibility = 'shared'))
    )
  );
CREATE POLICY "memory_media_insert" ON public.memory_media
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.memories m
      WHERE m.id = memory_id
        AND (public.is_couple_owner() OR (public.is_couple_member() AND m.visibility = 'shared' AND m.created_by = auth.uid()))
    )
  );
CREATE POLICY "memory_media_update" ON public.memory_media
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      WHERE m.id = memory_id
        AND (public.is_couple_owner() OR (public.is_couple_member() AND m.visibility = 'shared' AND m.created_by = auth.uid()))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.memories m
      WHERE m.id = memory_id
        AND (public.is_couple_owner() OR (public.is_couple_member() AND m.visibility = 'shared' AND m.created_by = auth.uid()))
    )
  );
CREATE POLICY "memory_media_delete" ON public.memory_media
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      WHERE m.id = memory_id
        AND (public.is_couple_owner() OR (public.is_couple_member() AND m.visibility = 'shared' AND m.created_by = auth.uid()))
    )
  );

-- Private storage bucket for memories
INSERT INTO storage.buckets (id, name, public)
VALUES ('memories-media', 'memories-media', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "memories_media_bucket_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'memories-media' AND (
      public.is_couple_owner()
      OR owner = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.memory_media mm
        JOIN public.memories m ON m.id = mm.memory_id
        WHERE mm.storage_path = name AND m.visibility = 'shared'
      )
      OR EXISTS (
        SELECT 1 FROM public.chapters c WHERE c.cover_media_path = name
      )
      OR EXISTS (
        SELECT 1 FROM public.couple_members cm WHERE cm.avatar_path = name
      )
    )
  );
CREATE POLICY "memories_media_bucket_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'memories-media' AND public.is_couple_member());
CREATE POLICY "memories_media_bucket_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'memories-media' AND (public.is_couple_owner() OR owner = auth.uid()));
