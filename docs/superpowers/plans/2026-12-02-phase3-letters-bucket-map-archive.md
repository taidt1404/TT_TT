# Couple Journey (Phase 3: Time-Capsule Letters, Bucket List, Memory Map & Archive Export) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phase 3 of the Couple Journey Web App — `letters` (private reflections & PostgreSQL server-time-locked time capsules with sealed-envelope metadata RPC), `bucket_items` + interactive OpenStreetMap/Leaflet memory map (`/bucket-map`) + optional coordinates in `MemoryForm`, 14-day letter unlock reminders, mobile/desktop navigation expansion (`Hộp thư`, `Dự định & Bản đồ`, `Xuất kỷ niệm`), and full JSON + printable keepsake book export (`/archive`).

**Architecture:** Extends `src/modules/` with `letters`, `bucket-map`, and `archive` domains backed by `supabase/migrations/202612020001_phase3_letters_bucket_and_fixes.sql`. Time-capsule secrecy is enforced in PostgreSQL via `is_letter_unlocked()` RLS policies and a `SECURITY DEFINER` `get_sealed_letters_metadata()` RPC that omits `body` until unlock. Client-side map rendering uses pure `leaflet` imported dynamically to avoid SSR/React 19 wrapper issues.

**Tech Stack:** Next.js 16.4.6 (App Router, TypeScript strict), Tailwind CSS v4, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `leaflet`, `@types/leaflet`, `vitest`, `@testing-library/react`.

## Global Constraints

- Spec source: `docs/superpowers/specs/2026-11-29-couple-journey-design.md` (Sections 3.4, 5.1–5.3, 6, 7, 8)
- UI language: Vietnamese throughout all user-facing copy, labels, validation errors, and empty states.
- Theme (*Warm Romantic Editorial & Modern Scrapbook*): background `#FAF6F0`, card `#FFFFFF`, border `#EAE0D5`, primary ink `#2D2622`, muted ink `#786B63`, primary accent `#C86D5B`, milestone gold `#C49A45`, secret badge `#5C5470`.
- Security: Public sign-up disabled; only `owner` and `partner` exist. PostgreSQL RLS enforces `owner_only` isolation and time-capsule unlock (`now()` server-side or target chapter active/passed). UI enforces `PrivacyCurtain` for `owner`.
- Timezone for calendar calculations & reminders: `Asia/Ho_Chi_Minh` (`UTC+7`).
- Mutations: Every `update`/`delete` Server Action validates UUIDs, checks `supabase.auth.getUser()`, checks `.select("id")` deleted/updated row count, and returns clear Vietnamese errors on 0-row/RLS failures.

---

## File Structure Map

- `supabase/migrations/202612020001_phase3_letters_bucket_and_fixes.sql`
- `src/modules/letters/{types.ts,schemas.ts,queries.ts,actions.ts}`
- `src/modules/bucket-map/{types.ts,schemas.ts,queries.ts,actions.ts}`
- `src/modules/archive/{types.ts,builder.ts,queries.ts}`
- `src/modules/journey/{types.ts,reminders.ts}` (modified to add `letter_unlock` reminders)
- `src/components/journey/RemindersPanel.tsx` & `src/app/(app)/page.tsx` (modified to pass letters)
- `src/components/memories/MemoryForm.tsx` (modified to add optional `latitude`/`longitude` coordinates + geolocation helper)
- `src/components/layout/{AppShell.tsx,MobileMoreSheet.tsx}` (modified/created for `Hộp thư`, `Dự định & Bản đồ`, `Xuất kỷ niệm`)
- `src/components/letters/LettersClient.tsx` & `src/app/(app)/letters/page.tsx`
- `src/components/bucket-map/{MemoriesMap.tsx,BucketMapClient.tsx}` & `src/app/(app)/bucket-map/page.tsx`
- `src/components/archive/ArchiveClient.tsx` & `src/app/(app)/archive/page.tsx`
- `docs/superpowers/plans/phase3-setup-checklist.md`
- `tests/modules/letters/{schemas.test.ts,actions.test.ts}`
- `tests/modules/bucket-map/{schemas.test.ts,actions.test.ts}`
- `tests/modules/archive/builder.test.ts`
- `tests/modules/journey/reminders.test.ts` (extended for `letter_unlock`)
- `tests/components/{LettersClient.test.tsx,BucketMapClient.test.tsx}`

---

### Task 1: Phase 3 Database Migration, Time-Capsule RLS & Sealed Metadata RPC

**Files:**
- Create: `supabase/migrations/202612020001_phase3_letters_bucket_and_fixes.sql`

**Interfaces:**
- Produces: PostgreSQL tables `letters`, `bucket_items`; helper `public.is_letter_unlocked(text, timestamptz, uuid)`; RPC `public.get_sealed_letters_metadata()`; RLS policies and `authenticated` grants.

- [ ] **Step 1: Write `supabase/migrations/202612020001_phase3_letters_bucket_and_fixes.sql`**

```sql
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
```

- [ ] **Step 2: Commit migration**

```powershell
git add supabase/migrations/202612020001_phase3_letters_bucket_and_fixes.sql
git commit -m "feat(db): add phase 3 letters, bucket_items, time-capsule RLS, and sealed metadata RPC"
```

---

### Task 2: `letters` Domain — Types, Schemas, Queries, Actions & Tests (TDD)

**Files:**
- Create: `src/modules/letters/types.ts`, `src/modules/letters/schemas.ts`, `src/modules/letters/queries.ts`, `src/modules/letters/actions.ts`
- Test: `tests/modules/letters/schemas.test.ts`, `tests/modules/letters/actions.test.ts`

**Interfaces:**
- Produces:
  - `LetterType = "reflection" | "time_capsule"`
  - `LetterItem` (`id`, `title`, `body: string | null`, `letterType`, `unlockAt`, `unlockChapterId`, `visibility`, `createdBy`, `createdAt`, `isLocked: boolean`)
  - `letterSchema` (requires `unlockAt` or `unlockChapterId` when `letterType === "time_capsule"`)
  - `listLetters()`, `createLetterAction(payload)`, `updateLetterAction(id, payload)`, `deleteLetterAction(id)`

- [ ] **Step 1: Write failing tests in `tests/modules/letters/schemas.test.ts`**
  - Verify `reflection` accepts empty `unlockAt` / `unlockChapterId`.
  - Verify `time_capsule` rejects when both `unlockAt` and `unlockChapterId` are missing with Vietnamese error.
  - Verify `time_capsule` accepts valid `unlockAt` or valid UUID `unlockChapterId`.
- [ ] **Step 2: Run tests to verify RED** (`npx vitest run tests/modules/letters/schemas.test.ts`)
- [ ] **Step 3: Implement `types.ts`, `schemas.ts`, `queries.ts`, `actions.ts`, and `tests/modules/letters/actions.test.ts`**
  - `listLetters()`: fetch `letters` (`order created_at desc`) AND `supabase.rpc("get_sealed_letters_metadata")` in parallel, deduplicate by `id` (unlocked rows from `letters` take precedence; sealed RPC rows map to `body: null, isLocked: true`; unlocked rows check server-side/current state and set `isLocked: false`).
  - `actions.ts`: `validateUuid`, `supabase.auth.getUser()`, `.select("id")` 0-row check on update/delete, `revalidatePath("/")`, `revalidatePath("/letters")`, `revalidatePath("/archive")`.
- [ ] **Step 4: Run tests, typecheck, lint, and commit**

```powershell
npx vitest run tests/modules/letters/
npx tsc --noEmit
git add src/modules/letters/ tests/modules/letters/
git commit -m "feat(letters): add types, time-capsule schemas, queries, actions, and tests"
```

---

### Task 3: `bucket-map` Domain — Types, Schemas, Queries, Actions & Tests (TDD)

**Files:**
- Create: `src/modules/bucket-map/types.ts`, `src/modules/bucket-map/schemas.ts`, `src/modules/bucket-map/queries.ts`, `src/modules/bucket-map/actions.ts`
- Test: `tests/modules/bucket-map/schemas.test.ts`, `tests/modules/bucket-map/actions.test.ts`

**Interfaces:**
- Produces:
  - `BucketCategory = "travel" | "food" | "experience" | "before_wedding" | "other"`
  - `BucketStatus = "pending" | "completed"`
  - `BucketItem`, `MemoryMapPin`
  - `bucketItemSchema`, `listBucketItems()`, `createBucketItemAction()`, `updateBucketItemAction()`, `deleteBucketItemAction()`

- [ ] **Step 1: Write failing schema tests in `tests/modules/bucket-map/schemas.test.ts`**
  - Verify blank title fails with Vietnamese error, valid `completed` item with `completedMemoryId` passes, invalid `completedMemoryId` fails with Vietnamese error.
- [ ] **Step 2: Run tests to verify RED** (`npx vitest run tests/modules/bucket-map/schemas.test.ts`)
- [ ] **Step 3: Implement `types.ts`, `schemas.ts`, `queries.ts`, `actions.ts`, and `tests/modules/bucket-map/actions.test.ts`**
  - `actions.ts`: UUID validation, `auth.getUser()`, `.select("id")` 0-row check on update/delete, `revalidatePath("/bucket-map")`, `revalidatePath("/archive")`.
- [ ] **Step 4: Run tests, typecheck, lint, and commit**

```powershell
npx vitest run tests/modules/bucket-map/
npx tsc --noEmit
git add src/modules/bucket-map/ tests/modules/bucket-map/
git commit -m "feat(bucket-map): add bucket list domain, schemas, actions, and tests"
```

---

### Task 4: Extend Reminders (`letter_unlock`), Memory Coordinates & Leaflet Dependencies

**Files:**
- Modify: `package.json` (install `leaflet`, `@types/leaflet`)
- Modify: `src/modules/journey/types.ts`
- Modify: `src/modules/journey/reminders.ts`
- Modify: `src/components/journey/RemindersPanel.tsx`
- Modify: `src/app/(app)/page.tsx`
- Modify: `src/components/memories/MemoryForm.tsx` (optional `latitude` / `longitude` inputs + `"Lấy vị trí hiện tại"` geolocation button)
- Test: `tests/modules/journey/reminders.test.ts`

**Interfaces:**
- Produces: `ReminderItem.kind` expanded with `"letter_unlock"`; `buildPhase1Reminders` accepts optional `letters?: LetterItem[]`; `MemoryForm` submits numeric `latitude` / `longitude` when entered.

- [ ] **Step 1: Install `leaflet` and `@types/leaflet`**

```powershell
npm install leaflet
npm install -D @types/leaflet
```

- [ ] **Step 2: Add failing `letter_unlock` reminder tests in `tests/modules/journey/reminders.test.ts`**
  - Test `time_capsule` letter with `unlockAt` within `0..14` days surfaces for `owner` (curtain off) and `shared` letter surfaces for `partner`, while `owner_only` letter hides when `curtainEnabled === true` or `role === "partner"`.
- [ ] **Step 3: Run test to verify RED** (`npx vitest run tests/modules/journey/reminders.test.ts`)
- [ ] **Step 4: Update `journey/types.ts`, `journey/reminders.ts`, `RemindersPanel.tsx`, `src/app/(app)/page.tsx`, and `MemoryForm.tsx`**
  - In `reminders.ts`: convert `letter.unlockAt` to Vietnam calendar date (`getTodayIsoVietnam(new Date(letter.unlockAt))`) so `0..14` day window aligns with `Asia/Ho_Chi_Minh`.
  - In `MemoryForm.tsx`: add collapsible/clean optional coordinate inputs (`Vĩ độ / Kinh độ`) + `"Lấy vị trí hiện tại"` button using `navigator.geolocation.getCurrentPosition`, preserving `initialMemory?.latitude` / `initialMemory?.longitude` in edit mode.
- [ ] **Step 5: Run tests, typecheck, and commit**

```powershell
npx vitest run tests/modules/journey/reminders.test.ts
npx tsc --noEmit
git add package.json package-lock.json src/modules/journey/ src/components/journey/RemindersPanel.tsx "src/app/(app)/page.tsx" src/components/memories/MemoryForm.tsx tests/modules/journey/reminders.test.ts
git commit -m "feat(reminders,memories): add letter unlock reminders, memory coordinates, and leaflet"
```

---

### Task 5: `archive` Domain — JSON Archive & Printable Keepsake Book Builder (TDD)

**Files:**
- Create: `src/modules/archive/types.ts`, `src/modules/archive/builder.ts`, `src/modules/archive/queries.ts`
- Test: `tests/modules/archive/builder.test.ts`

**Interfaces:**
- Consumes: `filterByPrivacyCurtain` (`@/modules/auth/privacy`), `getTodayIsoVietnam` (`@/modules/journey/counters`), all domain queries
- Produces: `CoupleArchiveBundle`, `buildArchiveBundle(...)`, `buildKeepsakeHtml(bundle)`, `getArchiveSnapshot()`

- [ ] **Step 1: Write failing tests in `tests/modules/archive/builder.test.ts`**
  - Verify `buildArchiveBundle` strips `owner_only` records (milestones, memories, profile items, care cycle, gifts, letters, bucket items) AND locked time-capsule bodies (`isLocked === true`) when `role === "partner"` or `curtainEnabled === true`.
  - Verify `buildKeepsakeHtml` escapes HTML (`<script>`) safely and formats Chapters, Memories, Unlocked Letters, and Completed Bucket Items in Vietnamese.
- [ ] **Step 2: Run test to verify RED** (`npx vitest run tests/modules/archive/builder.test.ts`)
- [ ] **Step 3: Implement `types.ts`, `builder.ts`, and `queries.ts`**
- [ ] **Step 4: Run tests, typecheck, and commit**

```powershell
npx vitest run tests/modules/archive/builder.test.ts
npx tsc --noEmit
git add src/modules/archive/ tests/modules/archive/
git commit -m "feat(archive): add privacy-aware archive bundle and printable keepsake HTML builder"
```

---

### Task 6: AppShell Navigation Expansion (`Hộp thư`, `Dự định & Bản đồ`, `Xuất kỷ niệm`) & `MobileMoreSheet`

**Files:**
- Create: `src/components/layout/MobileMoreSheet.tsx`
- Modify: `src/components/layout/AppShell.tsx`
- Modify: `tests/components/AppShell.test.tsx`

**Interfaces:**
- Produces: Desktop sidebar includes `Trang chủ`, `Hành trình`, `Về Cô ấy`, `Quà tặng`, `Hộp thư` (`/letters`), `Dự định & Bản đồ` (`/bucket-map`), `Ghi kỷ niệm`, `Xuất kỷ niệm` (`/archive`), `Cài đặt`; Mobile bottom 5-bar keeps `Trang chủ`, `Hành trình`, `+ Ghi nhanh`, `Về Cô ấy`, `Thêm` (which opens `MobileMoreSheet` listing `Quà tặng`, `Hộp thư`, `Dự định & Bản đồ`, `Xuất kỷ niệm`, `Cài đặt`).

- [ ] **Step 1: Implement `MobileMoreSheet.tsx` and update `AppShell.tsx`**
- [ ] **Step 2: Update `tests/components/AppShell.test.tsx` to verify Phase 3 links & MobileMoreSheet toggle**
- [ ] **Step 3: Run tests, typecheck, lint, and commit**

```powershell
npx vitest run tests/components/AppShell.test.tsx
npx tsc --noEmit
npm run lint
git add src/components/layout/MobileMoreSheet.tsx src/components/layout/AppShell.tsx tests/components/AppShell.test.tsx
git commit -m "feat(nav): add Letters, Bucket-Map, Archive navigation and MobileMoreSheet"
```

---

### Task 7: "Tâm sự & Hộp thư Tương lai" Page (`/letters`)

**Files:**
- Create: `src/components/letters/LettersClient.tsx`, `src/app/(app)/letters/page.tsx`
- Test: `tests/components/LettersClient.test.tsx`

**Interfaces:**
- Consumes: `listLetters()`, `getJourneySnapshot()` (for `chapters`), `createLetterAction()`, `updateLetterAction()`, `deleteLetterAction()`, `filterByPrivacyCurtain()`, `usePrivacyCurtain()`
- Produces: `/letters` page with tabs (*Tất cả*, *Hộp thư Tương lai*, *Tâm sự riêng* for `owner` when `!curtainEnabled`), sealed-envelope cards with live countdown (`Còn X ngày nữa` / target chapter name) when `isLocked`, envelope open/read view when unlocked, and create/edit/delete forms.

- [ ] **Step 1: Implement `LettersClient.tsx`, `src/app/(app)/letters/page.tsx`, and `tests/components/LettersClient.test.tsx`**
- [ ] **Step 2: Run tests, typecheck, lint, build, and commit**

```powershell
npx vitest run tests/components/LettersClient.test.tsx
npx tsc --noEmit
npm run lint
git add src/components/letters/ "src/app/(app)/letters/" tests/components/LettersClient.test.tsx
git commit -m "feat(letters): add Letters and Time-Capsule sealed envelope page"
```

---

### Task 8: "Bucket List & Bản đồ Kỷ niệm" Page (`/bucket-map`)

**Files:**
- Create: `src/components/bucket-map/MemoriesMap.tsx`, `src/components/bucket-map/BucketMapClient.tsx`, `src/app/(app)/bucket-map/page.tsx`
- Test: `tests/components/BucketMapClient.test.tsx`

**Interfaces:**
- Consumes: `listBucketItems()`, `listMemories()`, `createBucketItemAction()`, `updateBucketItemAction()`, `deleteBucketItemAction()`, `filterByPrivacyCurtain()`, `usePrivacyCurtain()`, `getTodayIsoVietnam()`
- Produces: `/bucket-map` page with two tabs (*Bucket List* & *Bản đồ Kỷ niệm*), category/status filters, quick *"Đánh dấu hoàn thành"* linking to an existing `Memory`, and interactive Leaflet + OpenStreetMap map displaying all visible memories with coordinates.

- [ ] **Step 1: Implement `MemoriesMap.tsx` (dynamic client-side `import("leaflet")` + marker cleanup on unmount + OpenStreetMap tiles), `BucketMapClient.tsx`, `src/app/(app)/bucket-map/page.tsx`, and `tests/components/BucketMapClient.test.tsx`**
- [ ] **Step 2: Run tests, typecheck, lint, build, and commit**

```powershell
npx vitest run tests/components/BucketMapClient.test.tsx
npx tsc --noEmit
npm run lint
git add src/components/bucket-map/ "src/app/(app)/bucket-map/" tests/components/BucketMapClient.test.tsx
git commit -m "feat(bucket-map): add Bucket List and OpenStreetMap Leaflet Memories Map page"
```

---

### Task 9: "Xuất kỷ niệm & Sách kỷ niệm" Page (`/archive`) & Phase 3 Setup Checklist

**Files:**
- Create: `src/components/archive/ArchiveClient.tsx`, `src/app/(app)/archive/page.tsx`, `docs/superpowers/plans/phase3-setup-checklist.md`

**Interfaces:**
- Consumes: `getArchiveSnapshot()`, `buildArchiveBundle()`, `buildKeepsakeHtml()`, `usePrivacyCurtain()`
- Produces: `/archive` page allowing instant JSON backup download and opening/printing the Warm Editorial Keepsake Book HTML (respecting `PrivacyCurtain` and `role`), plus Phase 3 Supabase checklist.

- [ ] **Step 1: Implement `ArchiveClient.tsx`, `src/app/(app)/archive/page.tsx`, and `docs/superpowers/plans/phase3-setup-checklist.md`**
- [ ] **Step 2: Run full verification suite & commit**

```powershell
npm test
npx tsc --noEmit
npm run lint
npm run build
git add src/components/archive/ "src/app/(app)/archive/" docs/superpowers/plans/phase3-setup-checklist.md
git commit -m "feat(archive): add Archive export page and Phase 3 setup checklist"
```
