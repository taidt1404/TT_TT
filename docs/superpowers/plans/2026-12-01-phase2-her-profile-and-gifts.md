# Couple Journey (Phase 2: Her Profile 2-Layer & Gifts / Wishlist) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phase 2 of the Couple Journey Web App — 2-layer "Về Cô ấy" profile (`shared` preferences/sizes/habits/dislikes + `owner_only` care tips, secret notes, and care-cycle forecasting), 2-layer "Quà tặng & Wishlist" (`shared` wishes vs `owner_only` surprise gift plans & reaction history), integration into the Dashboard's 14-day Reminders engine, and a quick-note modal in AppShell.

**Architecture:** Extends the modular `src/modules/` architecture with `src/modules/her-profile` and `src/modules/gifts`, backed by new Supabase PostgreSQL tables (`her_profile_items`, `her_care_cycles`, `gift_ideas`) with `owner_only` RLS policies and `authenticated` role grants. Pure domain logic (`cycle.ts`, `reminders.ts`, `schemas.ts`) is strictly unit-tested via Vitest, and all UI components follow the *Warm Romantic Editorial* palette and `PrivacyCurtain` filtering.

**Tech Stack:** Next.js 16.4.6 (App Router, TypeScript strict), Tailwind CSS v4, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `vitest`, `@testing-library/react`.

## Global Constraints

- Spec source: `docs/superpowers/specs/2026-11-29-couple-journey-design.md` (Sections 3.3, 5.1–5.3, 7, 8)
- UI language: Vietnamese throughout all user-facing copy, labels, validation errors, and empty states.
- Theme (*Warm Romantic Editorial & Modern Scrapbook*): background `#FAF6F0`, card `#FFFFFF`, border `#EAE0D5`, primary ink `#2D2622`, muted ink `#786B63`, primary accent `#C86D5B`, milestone gold `#C49A45`, secret badge `#5C5470`.
- Security: Public sign-up disabled; only `owner` and `partner` exist. PostgreSQL RLS enforces `owner_only` isolation; UI also enforces `PrivacyCurtain` for `owner`. External URLs (`reference_url`) must allow `http:`/`https:` schemes only (`isSafeHttpUrl`).
- Timezone for calendar calculations & reminders: `Asia/Ho_Chi_Minh` (`UTC+7`).
- Mutations: Every `update`/`delete` Server Action validates UUIDs, checks `supabase.auth.getUser()`, checks `.select("id")` deleted/updated row count, and returns clear Vietnamese errors on 0-row/RLS failures.

---

## File Structure Map

- `supabase/migrations/202612010001_phase2_her_profile_and_gifts.sql`
- `src/modules/her-profile/{types.ts,schemas.ts,cycle.ts,queries.ts,actions.ts}`
- `src/modules/gifts/{types.ts,schemas.ts,queries.ts,actions.ts}`
- `src/modules/journey/{types.ts,reminders.ts}` (modified to support `care_cycle` & `gift_plan` reminders)
- `src/components/journey/RemindersPanel.tsx` & `src/app/(app)/page.tsx` (modified to pass Phase 2 reminder data)
- `src/components/layout/{AppShell.tsx,QuickAddModal.tsx}` (modified/created for Phase 2 navigation & 10-second quick note)
- `src/components/her-profile/HerProfileClient.tsx` & `src/app/(app)/her-profile/page.tsx`
- `src/components/gifts/GiftsClient.tsx` & `src/app/(app)/gifts/page.tsx`
- `docs/superpowers/plans/phase2-setup-checklist.md`
- `tests/modules/her-profile/{schemas.test.ts,cycle.test.ts,actions.test.ts}`
- `tests/modules/gifts/{schemas.test.ts,actions.test.ts}`
- `tests/modules/journey/reminders.test.ts` (extended for Phase 2 reminders)

---

### Task 1: Phase 2 Database Migration & RLS Policies

**Files:**
- Create: `supabase/migrations/202612010001_phase2_her_profile_and_gifts.sql`

**Interfaces:**
- Produces: PostgreSQL tables `her_profile_items`, `her_care_cycles`, `gift_ideas`, `set_updated_at` triggers, RLS policies enforcing `owner_only` isolation, and `authenticated` table grants.

- [ ] **Step 1: Write `supabase/migrations/202612010001_phase2_her_profile_and_gifts.sql`**

```sql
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
```

- [ ] **Step 2: Commit migration**

```powershell
git add supabase/migrations/202612010001_phase2_her_profile_and_gifts.sql
git commit -m "feat(db): add phase 2 her_profile_items, her_care_cycles, and gift_ideas schema"
```

---

### Task 2: `her-profile` Domain — Types, Schemas & Care Cycle Prediction (TDD)

**Files:**
- Create: `src/modules/her-profile/types.ts`, `src/modules/her-profile/schemas.ts`, `src/modules/her-profile/cycle.ts`
- Test: `tests/modules/her-profile/schemas.test.ts`, `tests/modules/her-profile/cycle.test.ts`

**Interfaces:**
- Produces:
  - `HerProfileCategory = 'food_drink' | 'sizes_style' | 'habits' | 'dislikes_allergies' | 'care_tips' | 'secret_notes'`
  - `HerProfileItem`, `HerCareCycle`, `CycleForecast`
  - `herProfileItemSchema`, `herCareCycleSchema`, `defaultVisibilityForCategory(category)`
  - `predictNextCareCycle(cycle: HerCareCycle, todayIso: string): CycleForecast`

- [ ] **Step 1: Write failing tests**

Write `tests/modules/her-profile/schemas.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  defaultVisibilityForCategory,
  herCareCycleSchema,
  herProfileItemSchema,
} from "@/modules/her-profile/schemas";

describe("her-profile schemas", () => {
  it("defaults care_tips and secret_notes to owner_only", () => {
    expect(defaultVisibilityForCategory("care_tips")).toBe("owner_only");
    expect(defaultVisibilityForCategory("secret_notes")).toBe("owner_only");
    expect(defaultVisibilityForCategory("food_drink")).toBe("shared");
  });

  it("forces owner_only if care_tips/secret_notes are submitted without visibility or with shared", () => {
    const parsed = herProfileItemSchema.safeParse({
      category: "care_tips",
      label: "Khi giận",
      value: "Ôm trước, nói nhẹ nhàng",
      visibility: "shared",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.visibility).toBe("owner_only");
    }
  });

  it("validates cycle ranges in Vietnamese", () => {
    const bad = herCareCycleSchema.safeParse({
      lastPeriodStart: "2026-11-10",
      averageCycleDays: 10,
      averagePeriodDays: 5,
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.error.issues[0]?.message).toContain("18");
    }
  });
});
```

Write `tests/modules/her-profile/cycle.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { predictNextCareCycle } from "@/modules/her-profile/cycle";

describe("predictNextCareCycle", () => {
  const baseCycle = {
    id: "c1",
    lastPeriodStart: "2026-11-01",
    averageCycleDays: 28,
    averagePeriodDays: 5,
    comfortNotes: "Uống nước gừng ấm",
    visibility: "owner_only" as const,
    updatedBy: "u1",
  };

  it("predicts upcoming cycle within 3 days", () => {
    const res = predictNextCareCycle(baseCycle, "2026-11-27");
    expect(res.nextPeriodStartIso).toBe("2026-11-29");
    expect(res.daysUntilNext).toBe(2);
    expect(res.isCurrentlyInPeriod).toBe(false);
  });

  it("detects active period days", () => {
    const res = predictNextCareCycle(baseCycle, "2026-11-03");
    expect(res.isCurrentlyInPeriod).toBe(true);
    expect(res.currentPeriodDay).toBe(3);
  });

  it("advances across multiple elapsed cycles automatically", () => {
    const res = predictNextCareCycle(baseCycle, "2027-01-22");
    expect(res.nextPeriodStartIso).toBe("2027-01-24");
    expect(res.daysUntilNext).toBe(2);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/modules/her-profile/`
Expected: FAIL because modules don't exist yet.

- [ ] **Step 3: Implement `types.ts`, `schemas.ts`, and `cycle.ts`**

Write `src/modules/her-profile/types.ts`:

```ts
import type { PrivacyVisibility } from "@/modules/auth/types";

export type HerProfileCategory =
  | "food_drink"
  | "sizes_style"
  | "habits"
  | "dislikes_allergies"
  | "care_tips"
  | "secret_notes";

export interface HerProfileItem {
  id: string;
  category: HerProfileCategory;
  label: string;
  value: string;
  notes: string | null;
  visibility: PrivacyVisibility;
  updatedBy: string;
}

export interface HerCareCycle {
  id: string;
  lastPeriodStart: string;
  averageCycleDays: number;
  averagePeriodDays: number;
  comfortNotes: string | null;
  visibility: PrivacyVisibility;
  updatedBy: string;
}

export interface CycleForecast {
  nextPeriodStartIso: string;
  daysUntilNext: number;
  isCurrentlyInPeriod: boolean;
  currentPeriodDay: number | null;
}
```

Write `src/modules/her-profile/schemas.ts`:

```ts
import { z } from "zod";
import type { PrivacyVisibility } from "@/modules/auth/types";
import type { HerProfileCategory } from "./types";

const SECRET_CATEGORIES: ReadonlySet<HerProfileCategory> = new Set([
  "care_tips",
  "secret_notes",
]);

export function defaultVisibilityForCategory(
  category: HerProfileCategory
): PrivacyVisibility {
  return SECRET_CATEGORIES.has(category) ? "owner_only" : "shared";
}

export const herProfileItemSchema = z
  .object({
    category: z.enum([
      "food_drink",
      "sizes_style",
      "habits",
      "dislikes_allergies",
      "care_tips",
      "secret_notes",
    ]),
    label: z.string().trim().min(1, "Vui lòng nhập tên mục (vd: Trà sữa, Size giày)."),
    value: z.string().trim().min(1, "Vui lòng nhập nội dung chi tiết."),
    notes: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional().nullable(),
    visibility: z.enum(["shared", "owner_only"]).optional(),
  })
  .transform((data) => ({
    ...data,
    notes: data.notes && data.notes.length > 0 ? data.notes : null,
    visibility: SECRET_CATEGORIES.has(data.category)
      ? ("owner_only" as const)
      : (data.visibility ?? "shared"),
  }));

export const herCareCycleSchema = z.object({
  lastPeriodStart: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày bắt đầu chu kỳ gần nhất không hợp lệ."),
  averageCycleDays: z.coerce
    .number()
    .int()
    .min(18, "Độ dài chu kỳ trung bình từ 18 đến 45 ngày.")
    .max(45, "Độ dài chu kỳ trung bình từ 18 đến 45 ngày."),
  averagePeriodDays: z.coerce
    .number()
    .int()
    .min(2, "Số ngày hành kinh từ 2 đến 10 ngày.")
    .max(10, "Số ngày hành kinh từ 2 đến 10 ngày."),
  comfortNotes: z.string().trim().max(500, "Ghi chú chăm sóc tối đa 500 ký tự.").optional().nullable(),
  visibility: z.enum(["shared", "owner_only"]).default("owner_only"),
});
```

Write `src/modules/her-profile/cycle.ts`:

```ts
import { addDaysIso } from "@/modules/journey/counters";
import type { CycleForecast, HerCareCycle } from "./types";

function diffDaysSigned(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

export function predictNextCareCycle(
  cycle: HerCareCycle,
  todayIso: string
): CycleForecast {
  const elapsed = diffDaysSigned(cycle.lastPeriodStart, todayIso);
  if (elapsed < 0) {
    return {
      nextPeriodStartIso: cycle.lastPeriodStart,
      daysUntilNext: Math.abs(elapsed),
      isCurrentlyInPeriod: false,
      currentPeriodDay: null,
    };
  }

  const cycleIndex = Math.floor(elapsed / cycle.averageCycleDays);
  const currentCycleStartIso = addDaysIso(
    cycle.lastPeriodStart,
    cycleIndex * cycle.averageCycleDays
  );
  const dayInCycle = diffDaysSigned(currentCycleStartIso, todayIso) + 1;
  const isCurrentlyInPeriod = dayInCycle <= cycle.averagePeriodDays;

  const nextPeriodStartIso = addDaysIso(
    currentCycleStartIso,
    cycle.averageCycleDays
  );
  const daysUntilNext = diffDaysSigned(todayIso, nextPeriodStartIso);

  return {
    nextPeriodStartIso,
    daysUntilNext,
    isCurrentlyInPeriod,
    currentPeriodDay: isCurrentlyInPeriod ? dayInCycle : null,
  };
}
```

- [ ] **Step 4: Run tests and typecheck**

Run:
```powershell
npx vitest run tests/modules/her-profile/
npx tsc --noEmit
```
Expected: PASS (6/6 tests, 0 TS errors).

- [ ] **Step 5: Commit Task 2**

```powershell
git add src/modules/her-profile/types.ts src/modules/her-profile/schemas.ts src/modules/her-profile/cycle.ts tests/modules/her-profile/
git commit -m "feat(her-profile): add types, schemas, and care cycle forecasting"
```

---

### Task 3: `her-profile` Queries & Server Actions

**Files:**
- Create: `src/modules/her-profile/queries.ts`, `src/modules/her-profile/actions.ts`
- Test: `tests/modules/her-profile/actions.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient`, `herProfileItemSchema`, `herCareCycleSchema`
- Produces: `getHerProfileSnapshot()`, `createProfileItemAction(payload)`, `updateProfileItemAction(id, payload)`, `deleteProfileItemAction(id)`, `saveCareCycleAction(payload)`

- [ ] **Step 1: Write `src/modules/her-profile/queries.ts` and `src/modules/her-profile/actions.ts`**

Write `src/modules/her-profile/queries.ts`:

```ts
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { HerCareCycle, HerProfileItem } from "./types";

export async function getHerProfileSnapshot(): Promise<{
  items: HerProfileItem[];
  careCycle: HerCareCycle | null;
}> {
  const supabase = await createServerSupabaseClient();

  const [itemsRes, cycleRes] = await Promise.all([
    supabase
      .from("her_profile_items")
      .select("*")
      .order("category", { ascending: true })
      .order("updated_at", { ascending: false }),
    supabase
      .from("her_care_cycles")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const items: HerProfileItem[] = (itemsRes.data ?? []).map((row) => ({
    id: row.id,
    category: row.category,
    label: row.label,
    value: row.value,
    notes: row.notes,
    visibility: row.visibility,
    updatedBy: row.updated_by,
  }));

  const careCycle: HerCareCycle | null = cycleRes.data
    ? {
        id: cycleRes.data.id,
        lastPeriodStart: cycleRes.data.last_period_start,
        averageCycleDays: cycleRes.data.average_cycle_days,
        averagePeriodDays: cycleRes.data.average_period_days,
        comfortNotes: cycleRes.data.comfort_notes,
        visibility: cycleRes.data.visibility,
        updatedBy: cycleRes.data.updated_by,
      }
    : null;

  return { items, careCycle };
}
```

Write `src/modules/her-profile/actions.ts`:

```ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { herCareCycleSchema, herProfileItemSchema } from "./schemas";

export async function createProfileItemAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = herProfileItemSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu hồ sơ không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("her_profile_items").insert({
    category: parsed.data.category,
    label: parsed.data.label,
    value: parsed.data.value,
    notes: parsed.data.notes,
    visibility: parsed.data.visibility,
    updated_by: user.id,
  });

  if (error) return { error: "Không thể lưu mục hồ sơ (kiểm tra quyền truy cập)." };

  revalidatePath("/her-profile");
  return {};
}

export async function updateProfileItemAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const parsed = herProfileItemSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu hồ sơ không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("her_profile_items")
    .update({
      category: parsed.data.category,
      label: parsed.data.label,
      value: parsed.data.value,
      notes: parsed.data.notes,
      visibility: parsed.data.visibility,
      updated_by: user.id,
    })
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể cập nhật mục hồ sơ." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidatePath("/her-profile");
  return {};
}

export async function deleteProfileItemAction(id: string): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("her_profile_items")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể xóa mục này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidatePath("/her-profile");
  return {};
}

export async function saveCareCycleAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = herCareCycleSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu chu kỳ không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: existing } = await supabase
    .from("her_care_cycles")
    .select("id")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const row = {
    last_period_start: parsed.data.lastPeriodStart,
    average_cycle_days: parsed.data.averageCycleDays,
    average_period_days: parsed.data.averagePeriodDays,
    comfort_notes: parsed.data.comfortNotes ?? null,
    visibility: parsed.data.visibility,
    updated_by: user.id,
  };

  const { error } = existing
    ? await supabase.from("her_care_cycles").update(row).eq("id", existing.id)
    : await supabase.from("her_care_cycles").insert(row);

  if (error) return { error: "Không thể lưu thông tin chu kỳ (chỉ chủ sở hữu mới có quyền)." };

  revalidatePath("/");
  revalidatePath("/her-profile");
  return {};
}
```

- [ ] **Step 2: Write unit tests in `tests/modules/her-profile/actions.test.ts`**

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockRevalidatePath, mockUpdateSelect, mockDeleteSelect } =
  vi.hoisted(() => ({
    mockGetUser: vi.fn(),
    mockRevalidatePath: vi.fn(),
    mockUpdateSelect: vi.fn(),
    mockDeleteSelect: vi.fn(),
  }));

vi.mock("next/cache", () => ({ revalidatePath: mockRevalidatePath }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      update: () => ({ eq: () => ({ select: mockUpdateSelect }) }),
      delete: () => ({ eq: () => ({ select: mockDeleteSelect }) }),
    }),
  })),
}));

import {
  deleteProfileItemAction,
  updateProfileItemAction,
} from "@/modules/her-profile/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("her-profile actions guardrails", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid UUID on update/delete", async () => {
    expect((await updateProfileItemAction("bad", {})).error).toBe(
      "Mã định danh không hợp lệ."
    );
    expect((await deleteProfileItemAction("bad")).error).toBe(
      "Mã định danh không hợp lệ."
    );
  });

  it("returns error on 0-row update or delete", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    mockDeleteSelect.mockResolvedValue({ data: [], error: null });

    const upRes = await updateProfileItemAction(VALID_UUID, {
      category: "food_drink",
      label: "Trà sữa",
      value: "Ít đường",
    });
    expect(upRes.error).toBe("Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa.");

    const delRes = await deleteProfileItemAction(VALID_UUID);
    expect(delRes.error).toBe("Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa.");
  });
});
```

- [ ] **Step 3: Run tests, typecheck, and commit**

```powershell
npx vitest run tests/modules/her-profile/
npx tsc --noEmit
git add src/modules/her-profile/queries.ts src/modules/her-profile/actions.ts tests/modules/her-profile/actions.test.ts
git commit -m "feat(her-profile): add server queries, actions, and guardrail tests"
```

---

### Task 4: `gifts` Domain — Types, Schemas, Queries, Server Actions & Tests (TDD)

**Files:**
- Create: `src/modules/gifts/types.ts`, `src/modules/gifts/schemas.ts`, `src/modules/gifts/queries.ts`, `src/modules/gifts/actions.ts`
- Test: `tests/modules/gifts/schemas.test.ts`, `tests/modules/gifts/actions.test.ts`

**Interfaces:**
- Consumes: `isSafeHttpUrl` from `@/modules/memories/schemas`, `createServerSupabaseClient`
- Produces: `GiftStatus`, `GiftIdea`, `giftIdeaSchema`, `listGiftIdeas()`, `createGiftIdeaAction()`, `updateGiftIdeaAction()`, `deleteGiftIdeaAction()`

- [ ] **Step 1: Write failing schema tests in `tests/modules/gifts/schemas.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { giftIdeaSchema } from "@/modules/gifts/schemas";

describe("giftIdeaSchema", () => {
  it("accepts valid planned gift with https referenceUrl", () => {
    const res = giftIdeaSchema.safeParse({
      title: "Son Dior 999",
      referenceUrl: "https://example.com/dior",
      estimatedPrice: 950000,
      occasion: "Sinh nhật",
      plannedDate: "2026-12-10",
      status: "planned",
      visibility: "owner_only",
    });
    expect(res.success).toBe(true);
  });

  it("rejects javascript: referenceUrl and negative prices", () => {
    const badUrl = giftIdeaSchema.safeParse({
      title: "Quà",
      referenceUrl: "javascript:alert(1)",
    });
    expect(badUrl.success).toBe(false);

    const badPrice = giftIdeaSchema.safeParse({
      title: "Quà",
      estimatedPrice: -1000,
    });
    expect(badPrice.success).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/modules/gifts/schemas.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `types.ts`, `schemas.ts`, `queries.ts`, `actions.ts`, and `actions.test.ts`**

Write `src/modules/gifts/types.ts`:

```ts
import type { PrivacyVisibility } from "@/modules/auth/types";

export type GiftStatus = "wishlist" | "planned" | "gifted";

export interface GiftIdea {
  id: string;
  title: string;
  description: string | null;
  referenceUrl: string | null;
  estimatedPrice: number | null;
  occasion: string | null;
  plannedDate: string | null;
  status: GiftStatus;
  giftedAt: string | null;
  herReaction: string | null;
  visibility: PrivacyVisibility;
  createdBy: string;
}
```

Write `src/modules/gifts/schemas.ts`:

```ts
import { z } from "zod";
import { isSafeHttpUrl } from "@/modules/memories/schemas";

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Ngày phải đúng định dạng YYYY-MM-DD.",
  });

export const giftIdeaSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tên món quà."),
  description: z
    .string()
    .trim()
    .max(500, "Mô tả tối đa 500 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  referenceUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || isSafeHttpUrl(v), {
      message: "Link tham khảo phải bắt đầu bằng http:// hoặc https://.",
    }),
  estimatedPrice: z
    .union([z.coerce.number().int().min(0, "Giá dự kiến không được âm."), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  occasion: z
    .string()
    .trim()
    .max(100, "Tên dịp tặng tối đa 100 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  plannedDate: optionalIsoDate,
  status: z.enum(["wishlist", "planned", "gifted"]).default("wishlist"),
  giftedAt: optionalIsoDate,
  herReaction: z
    .string()
    .trim()
    .max(500, "Ghi chú cảm xúc tối đa 500 ký tự.")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  visibility: z.enum(["shared", "owner_only"]).default("owner_only"),
});
```

Write `src/modules/gifts/queries.ts`:

```ts
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GiftIdea } from "./types";

export async function listGiftIdeas(): Promise<GiftIdea[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("gift_ideas")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    referenceUrl: row.reference_url,
    estimatedPrice: row.estimated_price,
    occasion: row.occasion,
    plannedDate: row.planned_date,
    status: row.status,
    giftedAt: row.gifted_at,
    herReaction: row.her_reaction,
    visibility: row.visibility,
    createdBy: row.created_by,
  }));
}
```

Write `src/modules/gifts/actions.ts`:

```ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { giftIdeaSchema } from "./schemas";

export async function createGiftIdeaAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = giftIdeaSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu quà tặng không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("gift_ideas").insert({
    title: parsed.data.title,
    description: parsed.data.description,
    reference_url: parsed.data.referenceUrl,
    estimated_price: parsed.data.estimatedPrice,
    occasion: parsed.data.occasion,
    planned_date: parsed.data.plannedDate,
    status: parsed.data.status,
    gifted_at: parsed.data.giftedAt,
    her_reaction: parsed.data.herReaction,
    visibility: parsed.data.visibility,
    created_by: user.id,
  });

  if (error) return { error: "Không thể lưu ý tưởng quà tặng." };

  revalidatePath("/");
  revalidatePath("/gifts");
  return {};
}

export async function updateGiftIdeaAction(
  id: string,
  payload: unknown
): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const parsed = giftIdeaSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu quà tặng không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: updated, error } = await supabase
    .from("gift_ideas")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      reference_url: parsed.data.referenceUrl,
      estimated_price: parsed.data.estimatedPrice,
      occasion: parsed.data.occasion,
      planned_date: parsed.data.plannedDate,
      status: parsed.data.status,
      gifted_at: parsed.data.giftedAt,
      her_reaction: parsed.data.herReaction,
      visibility: parsed.data.visibility,
    })
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể cập nhật món quà." };
  if (!updated || updated.length === 0) {
    return { error: "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa." };
  }

  revalidatePath("/");
  revalidatePath("/gifts");
  return {};
}

export async function deleteGiftIdeaAction(id: string): Promise<{ error?: string }> {
  const parsedId = z.string().uuid("Mã định danh không hợp lệ.").safeParse(id);
  if (!parsedId.success) {
    return { error: parsedId.error.issues[0]?.message ?? "Mã định danh không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: deleted, error } = await supabase
    .from("gift_ideas")
    .delete()
    .eq("id", parsedId.data)
    .select("id");

  if (error) return { error: "Không thể xóa món quà này." };
  if (!deleted || deleted.length === 0) {
    return { error: "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa." };
  }

  revalidatePath("/");
  revalidatePath("/gifts");
  return {};
}
```

Write `tests/modules/gifts/actions.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockRevalidatePath, mockUpdateSelect, mockDeleteSelect } =
  vi.hoisted(() => ({
    mockGetUser: vi.fn(),
    mockRevalidatePath: vi.fn(),
    mockUpdateSelect: vi.fn(),
    mockDeleteSelect: vi.fn(),
  }));

vi.mock("next/cache", () => ({ revalidatePath: mockRevalidatePath }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      update: () => ({ eq: () => ({ select: mockUpdateSelect }) }),
      delete: () => ({ eq: () => ({ select: mockDeleteSelect }) }),
    }),
  })),
}));

import { deleteGiftIdeaAction, updateGiftIdeaAction } from "@/modules/gifts/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("gifts actions guardrails", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid UUID and 0-row delete/update", async () => {
    expect((await deleteGiftIdeaAction("bad")).error).toBe("Mã định danh không hợp lệ.");

    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    mockDeleteSelect.mockResolvedValue({ data: [], error: null });

    expect((await updateGiftIdeaAction(VALID_UUID, { title: "Hoa" })).error).toBe(
      "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa."
    );
    expect((await deleteGiftIdeaAction(VALID_UUID)).error).toBe(
      "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa."
    );
  });
});
```

- [ ] **Step 4: Run tests, typecheck, and commit**

```powershell
npx vitest run tests/modules/gifts/
npx tsc --noEmit
git add src/modules/gifts/ tests/modules/gifts/
git commit -m "feat(gifts): add types, safe schemas, queries, actions, and tests"
```

---

### Task 5: Extend 14-Day Reminders Engine & Dashboard Integration (TDD)

**Files:**
- Modify: `src/modules/journey/types.ts`
- Modify: `src/modules/journey/reminders.ts`
- Modify: `src/components/journey/RemindersPanel.tsx`
- Modify: `src/app/(app)/page.tsx`
- Test: `tests/modules/journey/reminders.test.ts`

**Interfaces:**
- Consumes: `predictNextCareCycle`, `HerCareCycle`, `GiftIdea`
- Produces: `ReminderItem.kind` expanded to `"birthday" | "milestone" | "love_days" | "care_cycle" | "gift_plan"`; `buildPhase1Reminders` accepts optional `careCycle?: HerCareCycle | null` and `giftIdeas?: GiftIdea[]`.

- [ ] **Step 1: Add failing Phase 2 reminder tests to `tests/modules/journey/reminders.test.ts`**

Append inside `describe("phase 1 14-day reminders", ...)` (or a new `describe` block in the same file):

```ts
  it("surfaces care cycle within 3 days and planned gifts within 14 days for owner when curtain is off", () => {
    const items = buildPhase1Reminders({
      settings: null,
      milestones: [],
      careCycle: {
        id: "c1",
        lastPeriodStart: "2026-11-04",
        averageCycleDays: 28,
        averagePeriodDays: 5,
        comfortNotes: "Chuẩn bị trà gừng ấm",
        visibility: "owner_only",
        updatedBy: "u1",
      },
      giftIdeas: [
        {
          id: "g1",
          title: "Khăn len cashmere",
          description: null,
          referenceUrl: null,
          estimatedPrice: 500000,
          occasion: "Mùa đông",
          plannedDate: "2026-12-05",
          status: "planned",
          giftedAt: null,
          herReaction: null,
          visibility: "owner_only",
          createdBy: "u1",
        },
        {
          id: "g2",
          title: "Quà đã tặng",
          description: null,
          referenceUrl: null,
          estimatedPrice: null,
          occasion: null,
          plannedDate: "2026-12-01",
          status: "gifted",
          giftedAt: "2026-11-20",
          herReaction: null,
          visibility: "shared",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: false,
    });

    expect(items.some((i) => i.id === "care-cycle" && i.subtitle.includes("Chuẩn bị trà gừng ấm"))).toBe(true);
    expect(items.some((i) => i.id === "gift-g1")).toBe(true);
    expect(items.some((i) => i.id === "gift-g2")).toBe(false);
  });

  it("hides owner_only care cycle and gift plans when curtain is enabled or partner logs in", () => {
    const items = buildPhase1Reminders({
      settings: null,
      milestones: [],
      careCycle: {
        id: "c1",
        lastPeriodStart: "2026-11-04",
        averageCycleDays: 28,
        averagePeriodDays: 5,
        comfortNotes: "Trà gừng",
        visibility: "owner_only",
        updatedBy: "u1",
      },
      giftIdeas: [
        {
          id: "g1",
          title: "Nhẫn bí mật",
          description: null,
          referenceUrl: null,
          estimatedPrice: null,
          occasion: null,
          plannedDate: "2026-12-05",
          status: "planned",
          giftedAt: null,
          herReaction: null,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: true,
    });

    expect(items).toHaveLength(0);
  });
```

- [ ] **Step 2: Run test to verify failure**

Run: `npx vitest run tests/modules/journey/reminders.test.ts`
Expected: FAIL (type/logic missing).

- [ ] **Step 3: Update `types.ts`, `reminders.ts`, `RemindersPanel.tsx`, and `src/app/(app)/page.tsx`**

Update `ReminderItem` in `src/modules/journey/types.ts`:
```ts
export interface ReminderItem {
  id: string;
  kind: "birthday" | "milestone" | "love_days" | "care_cycle" | "gift_plan";
  title: string;
  subtitle: string;
  dateIso: string;
  daysUntil: number;
  visibility: PrivacyVisibility;
}
```

Update `src/modules/journey/reminders.ts`:
- Import `predictNextCareCycle` and `HerCareCycle` from `@/modules/her-profile/*` and `GiftIdea` from `@/modules/gifts/types`.
- Add optional `careCycle?: HerCareCycle | null` and `giftIdeas?: GiftIdea[]` to `buildPhase1Reminders`:
  - Care cycle: if `careCycle && canViewVisibility(role, careCycle.visibility, curtainEnabled)`: compute `forecast = predictNextCareCycle(careCycle, todayIso)`. If `forecast.isCurrentlyInPeriod` or `forecast.daysUntilNext <= 3`:
    - `title: forecast.isCurrentlyInPeriod ? "Đang trong kỳ chăm sóc" : "Sắp tới kỳ chăm sóc cô ấy"`
    - `subtitle`: `${forecast.isCurrentlyInPeriod ? \`Ngày thứ \${forecast.currentPeriodDay}\` : \`Còn \${forecast.daysUntilNext} ngày nữa\`}${careCycle.comfortNotes ? \` · \${careCycle.comfortNotes}\` : ""}`
  - Planned gifts: for each `g` in `giftIdeas ?? []`: if `g.status === "planned" && g.plannedDate && canViewVisibility(role, g.visibility, curtainEnabled)`: if `0 <= daysUntil <= WINDOW_DAYS`, push `{ id: \`gift-\${g.id}\`, kind: "gift_plan", title: \`Quà: \${g.title}\`, subtitle: \`\${g.occasion ? g.occasion + " · " : ""}\${daysUntil === 0 ? "Hôm nay" : \`Còn \${daysUntil} ngày nữa\`}\`, dateIso: g.plannedDate, daysUntil, visibility: g.visibility }`.

Update `src/components/journey/RemindersPanel.tsx` to accept optional `careCycle?: HerCareCycle | null` and `giftIdeas?: GiftIdea[]` and pass them to `buildPhase1Reminders`.
Update `src/app/(app)/page.tsx` to fetch `getHerProfileSnapshot()` and `listGiftIdeas()` in `Promise.all` and pass `careCycle={herProfile.careCycle}` and `giftIdeas={giftIdeas}` to `<RemindersPanel />`.

- [ ] **Step 4: Run tests, typecheck, and commit**

```powershell
npx vitest run tests/modules/journey/reminders.test.ts
npx tsc --noEmit
git add src/modules/journey/types.ts src/modules/journey/reminders.ts src/components/journey/RemindersPanel.tsx "src/app/(app)/page.tsx" tests/modules/journey/reminders.test.ts
git commit -m "feat(reminders): integrate care cycle and planned gift reminders"
```

---

### Task 6: AppShell Navigation ("Về Cô ấy", "Quà tặng") & QuickAddModal ("+ Ghi nhanh")

**Files:**
- Create: `src/components/layout/QuickAddModal.tsx`
- Modify: `src/components/layout/AppShell.tsx`

**Interfaces:**
- Consumes: `createProfileItemAction`, `defaultVisibilityForCategory`, `usePrivacyCurtain`
- Produces: Desktop & mobile navigation linking `/`, `/timeline`, `/her-profile`, `/gifts`, `/settings` plus `+ Ghi nhanh` modal allowing 10-second profile note creation or jump to `/memories/new`.

- [ ] **Step 1: Create `src/components/layout/QuickAddModal.tsx`**

Supports two instant paths when clicking `+ Ghi nhanh`:
1. Link button `"Ghi kỷ niệm kèm ảnh"` -> navigates to `/memories/new` and closes modal.
2. Quick form `"Ghi nhanh thói quen / sở thích của cô ấy"` -> `category` (`food_drink`, `sizes_style`, `habits`, `dislikes_allergies`, plus `care_tips`/`secret_notes` for `owner`), `label`, `value`, `visibility` (owner-only toggle when not secret category), submits via `createProfileItemAction`, shows Vietnamese confirmation and resets.

- [ ] **Step 2: Update `src/components/layout/AppShell.tsx`**

- Desktop sidebar `NAV_ITEMS`: `Trang chủ` (`/`), `Hành trình` (`/timeline`), `Về Cô ấy` (`/her-profile`, `Heart` icon), `Quà tặng` (`/gifts`, `Gift` icon), `Ghi kỷ niệm` (`/memories/new`), `Cài đặt` (`/settings`), plus `+ Ghi nhanh` button at top of sidebar.
- Mobile bottom navigation (5 crisp items per Spec §5.2): `Trang chủ` (`/`), `Hành trình` (`/timeline`), `+ Ghi nhanh` (opens `QuickAddModal`), `Về Cô ấy` (`/her-profile`), `Quà & Cài đặt` or `Quà tặng` (`/gifts` + gear icon `/settings` in mobile top bar). Putting a `Settings` gear `<Link href="/settings">` cleanly in the mobile top bar keeps the 5-item bottom bar (`Trang chủ`, `Hành trình`, `+ Ghi nhanh`, `Về Cô ấy`, `Quà tặng`) uncluttered while keeping `/settings` 1 tap away on mobile!
- Highlight active route for nested paths (`item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)`).

- [ ] **Step 3: Type-check, lint, and commit**

```powershell
npx tsc --noEmit
npm run lint
git add src/components/layout/QuickAddModal.tsx src/components/layout/AppShell.tsx
git commit -m "feat(nav): add Her Profile, Gifts nav items and QuickAddModal"
```

---

### Task 7: "Về Cô ấy" Page (`/her-profile`) — 2-Layer Profile, Search & Care Cycle

**Files:**
- Create: `src/components/her-profile/HerProfileClient.tsx`, `src/app/(app)/her-profile/page.tsx`

**Interfaces:**
- Consumes: `getHerProfileSnapshot()`, `createProfileItemAction()`, `updateProfileItemAction()`, `deleteProfileItemAction()`, `saveCareCycleAction()`, `predictNextCareCycle()`, `filterByPrivacyCurtain()`, `usePrivacyCurtain()`
- Produces: `/her-profile` page with instant search, 2-layer tabs (*Hồ sơ chung* vs `🔒 Bí kíp & Quan tâm`), inline add/edit/delete for items, and Care Cycle tracker card (`owner` editable, hidden when `curtainEnabled` or `partner` if `owner_only`).

- [ ] **Step 1: Implement `HerProfileClient.tsx` and `src/app/(app)/her-profile/page.tsx`**
  - Category sections with Vietnamese titles & helpful placeholder hints:
    - `food_drink`: *Ăn uống & Đồ ngọt*
    - `sizes_style`: *Size đồ, giày, nhẫn & Gu*
    - `habits`: *Thói quen nhỏ*
    - `dislikes_allergies`: *Điều không thích / Dị ứng*
    - `care_tips`: *Bí kíp chăm sóc & Dỗ dành* (`owner_only`)
    - `secret_notes`: *Quan sát riêng & Chuẩn bị tương lai* (`owner_only`)
  - Instant search input filtering `label`, `value`, and `notes` case-insensitively.
  - `HerCareCycle` card inside the `🔒 Bí kíp & Quan tâm` tab (or visible in shared tab only if `visibility === 'shared'`) displaying `predictNextCareCycle(careCycle, todayIso)` forecast + edit form (`saveCareCycleAction`).

- [ ] **Step 2: Type-check, lint, build, and commit**

```powershell
npx tsc --noEmit
npm run lint
npm run build
git add src/components/her-profile/ "src/app/(app)/her-profile/"
git commit -m "feat(her-profile): add 2-layer Her Profile page with search and care cycle"
```

---

### Task 8: "Quà tặng & Wishlist" Page (`/gifts`) — 2-Layer Gift Planner

**Files:**
- Create: `src/components/gifts/GiftsClient.tsx`, `src/app/(app)/gifts/page.tsx`

**Interfaces:**
- Consumes: `listGiftIdeas()`, `createGiftIdeaAction()`, `updateGiftIdeaAction()`, `deleteGiftIdeaAction()`, `filterByPrivacyCurtain()`, `isSafeHttpUrl()`, `usePrivacyCurtain()`
- Produces: `/gifts` page with layer filter (*Tất cả*, *Gợi ý của cô ấy* `shared`, *Kế hoạch bí mật* `owner_only`), status filter (`wishlist`, `planned`, `gifted`), add/edit/delete gift modal/form, quick status transitions (including marking as `gifted` with `giftedAt` + `herReaction`), and VND price formatting (`Intl.NumberFormat('vi-VN')`).

- [ ] **Step 1: Implement `GiftsClient.tsx` and `src/app/(app)/gifts/page.tsx`**
  - Restrict `owner_only` layer and `Kế hoạch bí mật` filter strictly to `member.role === "owner" && !curtainEnabled`.
  - Allow `partner` to add/edit/delete her own `shared` wishlist suggestions (`"Gợi ý điều em thích"`).
  - Render `referenceUrl` links ONLY when `isSafeHttpUrl(gift.referenceUrl)` is true.

- [ ] **Step 2: Type-check, lint, build, and commit**

```powershell
npx tsc --noEmit
npm run lint
npm run build
git add src/components/gifts/ "src/app/(app)/gifts/"
git commit -m "feat(gifts): add 2-layer Gifts and Wishlist page"
```

---

### Task 9: Phase 2 Setup Checklist & Final Verification

**Files:**
- Create: `docs/superpowers/plans/phase2-setup-checklist.md`

- [ ] **Step 1: Write `docs/superpowers/plans/phase2-setup-checklist.md`**

```markdown
# Phase 2 Setup Checklist (Supabase)

1. Mở **Supabase Dashboard -> SQL Editor -> New query**.
2. Copy toàn bộ nội dung file `supabase/migrations/202612010001_phase2_her_profile_and_gifts.sql` và bấm **Run**.
3. Đẩy code lên GitHub (`git push`) để Vercel tự deploy bản Phase 2.
4. Kiểm tra thực tế bằng 2 tài khoản:
   - Tài khoản `owner` (`taidt@gmail.com`): tạo 1 mục `care_tips` (`owner_only`), cấu hình chu kỳ, và tạo 1 món quà `owner_only`; bật nút **Ẩn riêng tư** kiểm tra giao diện ẩn sạch toàn bộ mục bí mật.
   - Tài khoản `partner` (`trangngo@gmail.com`): mở `/her-profile` và `/gifts`, xác nhận chỉ thấy các mục `shared` và không thấy bất kỳ dữ liệu `owner_only` nào.
```

- [ ] **Step 2: Run full Phase 2 verification suite & commit**

```powershell
npm test
npx tsc --noEmit
npm run lint
npm run build
git add docs/superpowers/plans/phase2-setup-checklist.md
git commit -m "docs: add phase 2 Supabase setup checklist"
```
