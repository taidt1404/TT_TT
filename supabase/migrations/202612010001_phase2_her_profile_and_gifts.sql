-- 7. her_profile_items
CREATE TABLE public.her_profile_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (
    category IN (
      'food_drink',
      'sizes_style',
      'habits',
      'dislikes_allergies',
      'care_tips',
      'secret_notes'
    )
  ),
  label text NOT NULL,
  value text NOT NULL,
  notes text,
  visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only')),
  updated_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX her_profile_items_category_idx ON public.her_profile_items (category);

-- 8. her_care_cycles
CREATE TABLE public.her_care_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  last_period_start date NOT NULL,
  average_cycle_days integer NOT NULL DEFAULT 28 CHECK (average_cycle_days BETWEEN 18 AND 45),
  average_period_days integer NOT NULL DEFAULT 5 CHECK (average_period_days BETWEEN 2 AND 10),
  comfort_notes text,
  visibility text NOT NULL DEFAULT 'owner_only' CHECK (visibility IN ('shared', 'owner_only')),
  updated_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. gift_ideas
CREATE TABLE public.gift_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  reference_url text,
  estimated_price integer CHECK (estimated_price IS NULL OR estimated_price >= 0),
  occasion text,
  planned_date date,
  status text NOT NULL DEFAULT 'wishlist' CHECK (status IN ('wishlist', 'planned', 'gifted')),
  gifted_at date,
  her_reaction text,
  visibility text NOT NULL DEFAULT 'owner_only' CHECK (visibility IN ('shared', 'owner_only')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX gift_ideas_status_idx ON public.gift_ideas (status, planned_date);

-- Triggers
CREATE TRIGGER trg_her_profile_items_updated_at
  BEFORE UPDATE ON public.her_profile_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_her_care_cycles_updated_at
  BEFORE UPDATE ON public.her_care_cycles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_gift_ideas_updated_at
  BEFORE UPDATE ON public.gift_ideas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.her_profile_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.her_care_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_ideas ENABLE ROW LEVEL SECURITY;

-- Policies: her_profile_items
CREATE POLICY "her_profile_items_select" ON public.her_profile_items
  FOR SELECT USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "her_profile_items_insert" ON public.her_profile_items
  FOR INSERT WITH CHECK (
    auth.uid() = updated_by AND (
      public.is_couple_owner()
      OR (
        public.is_couple_member()
        AND visibility = 'shared'
        AND category NOT IN ('care_tips', 'secret_notes')
      )
    )
  );
CREATE POLICY "her_profile_items_update" ON public.her_profile_items
  FOR UPDATE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND category NOT IN ('care_tips', 'secret_notes'))
  ) WITH CHECK (
    auth.uid() = updated_by AND (
      public.is_couple_owner()
      OR (public.is_couple_member() AND visibility = 'shared' AND category NOT IN ('care_tips', 'secret_notes'))
    )
  );
CREATE POLICY "her_profile_items_delete" ON public.her_profile_items
  FOR DELETE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND updated_by = auth.uid())
  );

-- Policies: her_care_cycles
CREATE POLICY "her_care_cycles_select" ON public.her_care_cycles
  FOR SELECT USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "her_care_cycles_owner_write" ON public.her_care_cycles
  FOR ALL USING (public.is_couple_owner()) WITH CHECK (public.is_couple_owner());

-- Policies: gift_ideas
CREATE POLICY "gift_ideas_select" ON public.gift_ideas
  FOR SELECT USING (
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
  );
CREATE POLICY "gift_ideas_insert" ON public.gift_ideas
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND (
      public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
    )
  );
CREATE POLICY "gift_ideas_update" ON public.gift_ideas
  FOR UPDATE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  ) WITH CHECK (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );
CREATE POLICY "gift_ideas_delete" ON public.gift_ideas
  FOR DELETE USING (
    public.is_couple_owner()
    OR (public.is_couple_member() AND visibility = 'shared' AND created_by = auth.uid())
  );

-- Authenticated role privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON public.her_profile_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.her_care_cycles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gift_ideas TO authenticated;
