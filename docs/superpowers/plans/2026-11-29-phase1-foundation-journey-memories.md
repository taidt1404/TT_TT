# Couple Journey (Phase 1: Foundation, Journey & Memories) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phase 1 of the private Couple Journey Web App — Next.js App Router + Supabase Auth/PostgreSQL/RLS/Storage, Warm Romantic Editorial UI, 2-layer privacy (`owner` / `partner` + Privacy Curtain), Day Counters & 14-day In-app Reminders, Chapters & Milestones Timeline, and Memories with client-side WebP compression and Polaroid Lightbox.

**Architecture:** Modular domain layout under `src/modules/{auth,journey,memories}` backed by Supabase PostgreSQL with Row Level Security (`visibility IN ('shared', 'owner_only')`) and a `MediaStorageAdapter` boundary using Supabase private bucket `memories-media`. Server Components hydrate initial data via `@supabase/ssr` while interactive forms/modals use typed Server Actions and client-side WebP compression.

**Tech Stack:** Next.js 15 (App Router, TypeScript strict), Tailwind CSS v4, `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `vitest`, `@testing-library/react`.

## Global Constraints

- Spec source: `docs/superpowers/specs/2026-11-29-couple-journey-design.md`
- UI language: Vietnamese throughout all user-facing copy, labels, validation errors, and empty states.
- Theme (*Warm Romantic Editorial & Modern Scrapbook*): background `#FAF6F0`, card `#FFFFFF`, border `#EAE0D5`, primary ink `#2D2622`, muted ink `#786B63`, primary accent `#C86D5B`, milestone gold `#C49A45`, secret badge `#5C5470`.
- Fonts: `Lora` (display/headings) and `Be Vietnam Pro` (body/inputs) loaded via `next/font/google`.
- Security: Public sign-up is disabled; only `owner` and `partner` roles exist in `couple_members`. PostgreSQL RLS enforces `owner_only` isolation; UI also provides `PrivacyCurtain` for `owner`.
- Media: Client-side WebP compression (`maxWidth = 1600`, `quality = 0.82`) before uploading to private bucket `memories-media`; videos use external links (`video_link`).
- Timezone for calendar calculations & reminders: `Asia/Ho_Chi_Minh` (`UTC+7`).
- Node/npm baseline in workspace: Node `v26.5.1`, npm `11.17.0`.

---

## File Structure Map

- `package.json`, `tsconfig.json`, `vitest.config.ts`, `.env.example`, `.gitignore`
- `supabase/migrations/202611290001_phase1_schema_and_rls.sql`
- `src/app/layout.tsx`, `src/app/globals.css`
- `src/lib/supabase/{client.ts,server.ts,middleware.ts}`, `src/middleware.ts`
- `src/modules/auth/{types.ts,privacy.ts,context.tsx,actions.ts}`
- `src/modules/journey/{types.ts,schemas.ts,counters.ts,reminders.ts,queries.ts,actions.ts}`
- `src/modules/memories/{types.ts,schemas.ts,draft.ts,image-compression.ts,queries.ts,actions.ts}`
- `src/modules/memories/storage/{types.ts,supabase-adapter.ts}`
- `src/components/ui/{PaperCard.tsx,VisibilityBadge.tsx,PolaroidCard.tsx,LightboxModal.tsx}`
- `src/components/layout/AppShell.tsx`
- `src/components/journey/{OnboardingCard.tsx,DayCountersHero.tsx,RemindersPanel.tsx,TimelineView.tsx,SettingsClient.tsx}`
- `src/components/memories/{RecentMemoriesGrid.tsx,MemoryForm.tsx,MemoryDetailClient.tsx}`
- `src/app/login/page.tsx`
- `src/app/(app)/layout.tsx`, `src/app/(app)/page.tsx`, `src/app/(app)/timeline/page.tsx`, `src/app/(app)/memories/new/page.tsx`, `src/app/(app)/memories/[id]/page.tsx`, `src/app/(app)/settings/page.tsx`
- `tests/modules/auth/privacy.test.ts`
- `tests/modules/journey/{counters.test.ts,reminders.test.ts,schemas.test.ts}`
- `tests/modules/memories/{schemas.test.ts,draft.test.ts}`

---

### Task 1: Project Scaffolding, Theme & Vitest Setup

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `.gitignore`
- Create: `src/app/globals.css`, `src/app/layout.tsx`

**Interfaces:**
- Produces: Next.js App Router app with Tailwind v4 theme variables (`--color-paper`, `--color-ink`, `--color-accent`, `--color-gold`, `--color-secret`) and `npm test` running `vitest run`.

- [ ] **Step 1: Scaffold Next.js dependencies and config files**

Run `create-next-app` into a temporary folder or initialize directly since `docs/` and `.git/` already exist in `d:\WorkSpace\Projects\TT_TT`:

```powershell
npx --yes create-next-app@latest _tmp_app --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack
```

Then move scaffolded files (excluding `_tmp_app/.git` if created) into `d:\WorkSpace\Projects\TT_TT` and remove `_tmp_app`:

```powershell
Get-ChildItem -Force _tmp_app | Where-Object { $_.Name -ne ".git" } | Move-Item -Destination . -Force
Remove-Item -Recurse -Force _tmp_app
```

- [ ] **Step 2: Install runtime and test dependencies**

```powershell
npm install @supabase/supabase-js @supabase/ssr zod lucide-react
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

- [ ] **Step 3: Create `vitest.config.ts`, `.env.example`, and add `"test"` script in `package.json`**

Write `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

Write `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Ensure `package.json` `"scripts"` includes:
```json
"test": "vitest run --passWithNoTests",
"test:watch": "vitest"
```

- [ ] **Step 4: Configure Warm Romantic Editorial theme in `src/app/globals.css` and `src/app/layout.tsx`**

Write `src/app/globals.css`:

```css
@import "tailwindcss";

:root {
  --color-paper: #faf6f0;
  --color-card: #ffffff;
  --color-border: #eae0d5;
  --color-ink: #2d2622;
  --color-muted: #786b63;
  --color-accent: #c86d5b;
  --color-accent-hover: #b35a49;
  --color-gold: #c49a45;
  --color-secret: #5c5470;
}

body {
  background-color: var(--color-paper);
  color: var(--color-ink);
  font-family: var(--font-sans), system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3, .font-serif-editorial {
  font-family: var(--font-serif), Georgia, serif;
}
```

Write `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { Lora, Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Hành Trình Của Chúng Mình",
  description: "Không gian riêng tư lưu giữ hành trình từ lúc mới quen đến ngày về chung một nhà.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${lora.variable} ${beVietnam.variable}`}>
      <body className="min-h-screen bg-[#FAF6F0] text-[#2D2622] antialiased">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 5: Verify build & test runner work**

Run:
```powershell
npm run test
npm run build
```
Expected: Vitest exits 0 (`--passWithNoTests`), `next build` exits 0.

- [ ] **Step 6: Commit scaffolding**

```powershell
git add -A
git commit -m "chore: scaffold Next.js app with editorial theme and vitest"
```

---

### Task 2: Supabase Schema, RLS Policies & Private Media Bucket Migration

**Files:**
- Create: `supabase/migrations/202611290001_phase1_schema_and_rls.sql`
- Create: `supabase/seed.sql`

**Interfaces:**
- Produces: PostgreSQL tables `couple_members`, `couple_settings`, `chapters`, `milestones`, `memories`, `memory_media`; helper functions `current_couple_role()`, `is_couple_member()`, `is_couple_owner()`; RLS policies enforcing `owner_only` isolation; private bucket `memories-media`.

- [ ] **Step 1: Write migration SQL `supabase/migrations/202611290001_phase1_schema_and_rls.sql`**

```sql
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
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Policies: chapters (both members read; owner manages or partner adds? owner manages stages)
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
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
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
    public.is_couple_owner() OR (public.is_couple_member() AND visibility = 'shared')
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
  FOR SELECT USING (bucket_id = 'memories-media' AND public.is_couple_member());
CREATE POLICY "memories_media_bucket_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'memories-media' AND public.is_couple_member());
CREATE POLICY "memories_media_bucket_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'memories-media' AND (public.is_couple_owner() OR owner = auth.uid()));
```

- [ ] **Step 2: Create `supabase/seed.sql` documentation/template**

```sql
-- Replace UUIDs below with the two user IDs created in Supabase Dashboard -> Authentication -> Users
-- (Disable public sign-ups in Authentication -> Providers -> Email).

-- INSERT INTO public.couple_members (user_id, role, display_name) VALUES
--   ('00000000-0000-0000-0000-000000000001', 'owner', 'Anh'),
--   ('00000000-0000-0000-0000-000000000002', 'partner', 'Em');
```

- [ ] **Step 3: Commit migration and seed template**

```powershell
git add supabase/
git commit -m "feat(db): add phase 1 schema, RLS policies, and private media bucket"
```

---

### Task 3: Auth Module, Privacy Curtain Logic & Supabase SSR Clients

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, `src/middleware.ts`
- Create: `src/modules/auth/types.ts`, `src/modules/auth/privacy.ts`, `src/modules/auth/context.tsx`, `src/modules/auth/actions.ts`
- Test: `tests/modules/auth/privacy.test.ts`

**Interfaces:**
- Produces:
  - `CoupleRole = 'owner' | 'partner'`
  - `PrivacyVisibility = 'shared' | 'owner_only'`
  - `CoupleMember` `{ userId: string; role: CoupleRole; displayName: string; avatarPath: string | null }`
  - `canViewVisibility(role: CoupleRole, visibility: PrivacyVisibility, curtainEnabled: boolean): boolean`
  - `filterByPrivacyCurtain<T extends { visibility: PrivacyVisibility }>(items: T[], role: CoupleRole, curtainEnabled: boolean): T[]`
  - `createClient()` (browser) and `createServerSupabaseClient()` (server)

- [ ] **Step 1: Write failing unit tests in `tests/modules/auth/privacy.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { canViewVisibility, filterByPrivacyCurtain } from "@/modules/auth/privacy";

describe("privacy visibility & curtain", () => {
  it("allows owner to see owner_only when curtain is off", () => {
    expect(canViewVisibility("owner", "owner_only", false)).toBe(true);
    expect(canViewVisibility("owner", "shared", false)).toBe(true);
  });

  it("hides owner_only from owner when privacy curtain is enabled", () => {
    expect(canViewVisibility("owner", "owner_only", true)).toBe(false);
    expect(canViewVisibility("owner", "shared", true)).toBe(true);
  });

  it("never allows partner to view owner_only regardless of curtain", () => {
    expect(canViewVisibility("partner", "owner_only", false)).toBe(false);
    expect(canViewVisibility("partner", "owner_only", true)).toBe(false);
    expect(canViewVisibility("partner", "shared", false)).toBe(true);
  });

  it("filters item arrays cleanly", () => {
    const items = [
      { id: "1", visibility: "shared" as const },
      { id: "2", visibility: "owner_only" as const },
    ];
    expect(filterByPrivacyCurtain(items, "owner", false)).toHaveLength(2);
    expect(filterByPrivacyCurtain(items, "owner", true).map((x) => x.id)).toEqual(["1"]);
    expect(filterByPrivacyCurtain(items, "partner", false).map((x) => x.id)).toEqual(["1"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/modules/auth/privacy.test.ts`
Expected: FAIL because `@/modules/auth/privacy` does not exist.

- [ ] **Step 3: Implement `src/modules/auth/types.ts` and `src/modules/auth/privacy.ts`**

Write `src/modules/auth/types.ts`:

```ts
export type CoupleRole = "owner" | "partner";

export type PrivacyVisibility = "shared" | "owner_only";

export interface CoupleMember {
  userId: string;
  role: CoupleRole;
  displayName: string;
  avatarPath: string | null;
}
```

Write `src/modules/auth/privacy.ts`:

```ts
import type { CoupleRole, PrivacyVisibility } from "./types";

export function canViewVisibility(
  role: CoupleRole,
  visibility: PrivacyVisibility,
  curtainEnabled: boolean
): boolean {
  if (visibility === "shared") return true;
  if (role !== "owner") return false;
  return !curtainEnabled;
}

export function filterByPrivacyCurtain<
  T extends { visibility: PrivacyVisibility }
>(items: T[], role: CoupleRole, curtainEnabled: boolean): T[] {
  return items.filter((item) =>
    canViewVisibility(role, item.visibility, curtainEnabled)
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/modules/auth/privacy.test.ts`
Expected: PASS (4/4 tests).

- [ ] **Step 5: Implement Supabase SSR clients, middleware, `PrivacyCurtainProvider`, and auth actions**

Write `src/lib/supabase/client.ts`:

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

Write `src/lib/supabase/server.ts`:

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component
          }
        },
      },
    }
  );
}
```

Write `src/lib/supabase/middleware.ts`:

```ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginRoute = request.nextUrl.pathname.startsWith("/login");
  if (!user && !isLoginRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isLoginRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
```

Write `src/middleware.ts`:

```ts
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

Write `src/modules/auth/context.tsx`:

```tsx
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { CoupleMember } from "./types";

interface AuthContextValue {
  member: CoupleMember;
  curtainEnabled: boolean;
  toggleCurtain: () => void;
}

const PrivacyCurtainContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "couple_privacy_curtain";

export function PrivacyCurtainProvider({
  member,
  children,
}: {
  member: CoupleMember;
  children: React.ReactNode;
}) {
  const [curtainEnabled, setCurtainEnabled] = useState(false);

  useEffect(() => {
    if (member.role !== "owner") return;
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved === "1") setCurtainEnabled(true);
  }, [member.role]);

  const toggleCurtain = () => {
    if (member.role !== "owner") return;
    setCurtainEnabled((prev) => {
      const next = !prev;
      window.sessionStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  };

  return (
    <PrivacyCurtainContext.Provider
      value={{ member, curtainEnabled, toggleCurtain }}
    >
      {children}
    </PrivacyCurtainContext.Provider>
  );
}

export function usePrivacyCurtain() {
  const ctx = useContext(PrivacyCurtainContext);
  if (!ctx) {
    throw new Error("usePrivacyCurtain must be used inside PrivacyCurtainProvider");
  }
  return ctx;
}
```

Write `src/modules/auth/actions.ts`:

```ts
"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { CoupleMember } from "./types";

export async function getCurrentMember(): Promise<CoupleMember | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("couple_members")
    .select("user_id, role, display_name, avatar_path")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) return null;

  return {
    userId: data.user_id,
    role: data.role,
    displayName: data.display_name,
    avatarPath: data.avatar_path,
  };
}

export async function signInAction(formData: FormData): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Vui lòng nhập đầy đủ email và mật khẩu." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "Email hoặc mật khẩu chưa đúng." };
  }

  redirect("/");
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}
```

- [ ] **Step 6: Commit Task 3**

```powershell
git add src/lib/supabase src/middleware.ts src/modules/auth tests/modules/auth
git commit -m "feat(auth): add Supabase SSR auth, role helpers, and privacy curtain"
```

---

### Task 4: Journey Domain — Day Counters, 14-Day Reminders & Zod Schemas

**Files:**
- Create: `src/modules/journey/types.ts`, `src/modules/journey/schemas.ts`, `src/modules/journey/counters.ts`, `src/modules/journey/reminders.ts`
- Test: `tests/modules/journey/counters.test.ts`, `tests/modules/journey/reminders.test.ts`, `tests/modules/journey/schemas.test.ts`

**Interfaces:**
- Produces:
  - `computeJourneyCounters(settings: CoupleSettings, todayIso: string): JourneyCounters`
  - `getTodayIsoVietnam(now?: Date): string`
  - `buildPhase1Reminders(input: { settings: CoupleSettings | null; milestones: Milestone[]; todayIso: string; role: CoupleRole; curtainEnabled: boolean }): ReminderItem[]`
  - `coupleSettingsSchema`, `chapterSchema`, `milestoneSchema`

- [ ] **Step 1: Write failing tests in `tests/modules/journey/counters.test.ts`, `reminders.test.ts`, and `schemas.test.ts`**

Write `tests/modules/journey/counters.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  computeJourneyCounters,
  daysBetweenCalendarDates,
  findNextDayMilestone,
} from "@/modules/journey/counters";

describe("journey day counters", () => {
  it("calculates inclusive day counts across leap years", () => {
    expect(daysBetweenCalendarDates("2024-02-28", "2024-03-01")).toBe(3);
    expect(daysBetweenCalendarDates("2026-11-29", "2026-11-29")).toBe(1);
  });

  it("computes metDays, datingDays, and next milestone target", () => {
    const res = computeJourneyCounters(
      {
        id: "s1",
        spaceTitle: "Hành trình",
        metDate: "2025-01-01",
        datingStartDate: "2025-06-01",
        engagedDate: null,
        marriedDate: null,
        partnerBirthday: "2000-12-10",
        activeChapterId: null,
      },
      "2025-09-08"
    );
    expect(res.datingDays).toBe(100);
    expect(res.metDays).toBe(251);
    expect(res.nextLoveMilestone).toEqual({
      targetDays: 200,
      daysRemaining: 100,
      targetDateIso: "2025-12-17",
    });
  });

  it("picks 100, 200, 365, 500, 730, 1000 milestones cleanly", () => {
    expect(findNextDayMilestone(1, "2026-01-01")?.targetDays).toBe(100);
    expect(findNextDayMilestone(365, "2026-01-01")?.targetDays).toBe(500);
  });
});
```

Write `tests/modules/journey/reminders.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildPhase1Reminders } from "@/modules/journey/reminders";

describe("phase 1 14-day reminders", () => {
  const baseSettings = {
    id: "s1",
    spaceTitle: "Chúng mình",
    metDate: "2024-10-01",
    datingStartDate: "2025-12-05",
    engagedDate: null,
    marriedDate: null,
    partnerBirthday: "2001-12-03",
    activeChapterId: null,
  };

  it("surfaces partner birthday and annual recurring milestones within 14 days", () => {
    const items = buildPhase1Reminders({
      settings: baseSettings,
      milestones: [
        {
          id: "m1",
          chapterId: null,
          title: "Ngày tỏ tình",
          eventDate: "2025-12-05",
          description: null,
          isAnnualRecurring: true,
          visibility: "shared",
          createdBy: "u1",
        },
        {
          id: "m2",
          chapterId: null,
          title: "Mua nhẫn bí mật",
          eventDate: "2026-12-02",
          description: null,
          isAnnualRecurring: false,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: false,
    });

    expect(items.map((i) => i.id)).toContain("birthday");
    expect(items.map((i) => i.id)).toContain("milestone-m1");
    expect(items.map((i) => i.id)).toContain("milestone-m2");
  });

  it("hides owner_only milestones when curtain is on or role is partner", () => {
    const items = buildPhase1Reminders({
      settings: baseSettings,
      milestones: [
        {
          id: "m2",
          chapterId: null,
          title: "Mua nhẫn bí mật",
          eventDate: "2026-12-02",
          description: null,
          isAnnualRecurring: false,
          visibility: "owner_only",
          createdBy: "u1",
        },
      ],
      todayIso: "2026-11-29",
      role: "owner",
      curtainEnabled: true,
    });

    expect(items.some((i) => i.id === "milestone-m2")).toBe(false);
  });
});
```

Write `tests/modules/journey/schemas.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { chapterSchema, coupleSettingsSchema, milestoneSchema } from "@/modules/journey/schemas";

describe("journey schemas", () => {
  it("validates Vietnamese error when title is blank", () => {
    const res = chapterSchema.safeParse({
      stage: "dating",
      title: "",
      startDate: "2025-06-01",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid couple settings and milestone", () => {
    expect(
      coupleSettingsSchema.safeParse({
        spaceTitle: "Hai đứa mình",
        metDate: "2024-09-01",
        datingStartDate: "2025-01-01",
      }).success
    ).toBe(true);

    expect(
      milestoneSchema.safeParse({
        title: "Chuyến đi Đà Lạt",
        eventDate: "2025-08-15",
        isAnnualRecurring: false,
        visibility: "shared",
      }).success
    ).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to confirm failure**

Run: `npx vitest run tests/modules/journey/`
Expected: FAIL because modules don't exist yet.

- [ ] **Step 3: Implement `types.ts`, `schemas.ts`, `counters.ts`, and `reminders.ts`**

Write `src/modules/journey/types.ts`:

```ts
import type { PrivacyVisibility } from "@/modules/auth/types";

export type ChapterStage =
  | "getting_to_know"
  | "dating"
  | "engaged"
  | "married"
  | "custom";

export interface CoupleSettings {
  id: string;
  spaceTitle: string;
  metDate: string | null;
  datingStartDate: string | null;
  engagedDate: string | null;
  marriedDate: string | null;
  partnerBirthday: string | null;
  activeChapterId: string | null;
}

export interface Chapter {
  id: string;
  stage: ChapterStage;
  title: string;
  subtitle: string | null;
  startDate: string;
  endDate: string | null;
  coverMediaPath: string | null;
  sortOrder: number;
}

export interface Milestone {
  id: string;
  chapterId: string | null;
  title: string;
  eventDate: string;
  description: string | null;
  isAnnualRecurring: boolean;
  visibility: PrivacyVisibility;
  createdBy: string;
}

export interface NextMilestoneTarget {
  targetDays: number;
  daysRemaining: number;
  targetDateIso: string;
}

export interface JourneyCounters {
  metDays: number | null;
  datingDays: number | null;
  engagedDays: number | null;
  marriedDays: number | null;
  nextLoveMilestone: NextMilestoneTarget | null;
}

export interface ReminderItem {
  id: string;
  kind: "birthday" | "milestone" | "love_days";
  title: string;
  subtitle: string;
  dateIso: string;
  daysUntil: number;
  visibility: PrivacyVisibility;
}
```

Write `src/modules/journey/schemas.ts`:

```ts
import { z } from "zod";

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Ngày phải đúng định dạng YYYY-MM-DD.",
  });

export const coupleSettingsSchema = z.object({
  spaceTitle: z.string().trim().min(1, "Vui lòng đặt tên không gian cặp đôi."),
  metDate: optionalIsoDate,
  datingStartDate: optionalIsoDate,
  engagedDate: optionalIsoDate,
  marriedDate: optionalIsoDate,
  partnerBirthday: optionalIsoDate,
  activeChapterId: z.string().uuid().optional().nullable(),
});

export const chapterSchema = z.object({
  stage: z.enum([
    "getting_to_know",
    "dating",
    "engaged",
    "married",
    "custom",
  ]),
  title: z.string().trim().min(1, "Vui lòng nhập tên Chương."),
  subtitle: z.string().trim().optional().nullable(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày bắt đầu không hợp lệ."),
  endDate: optionalIsoDate,
});

export const milestoneSchema = z.object({
  chapterId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1, "Vui lòng nhập tên cột mốc."),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày diễn ra không hợp lệ."),
  description: z.string().trim().optional().nullable(),
  isAnnualRecurring: z.boolean().default(false),
  visibility: z.enum(["shared", "owner_only"]).default("shared"),
});
```

Write `src/modules/journey/counters.ts`:

```ts
import type { CoupleSettings, JourneyCounters, NextMilestoneTarget } from "./types";

const DAY_MS = 86_400_000;
const LOVE_MILESTONES = [100, 200, 300, 365, 500, 730, 1000, 1095, 1461, 1500, 2000, 3000, 3650];

export function getTodayIsoVietnam(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function parseUtcDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseUtcDate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenCalendarDates(startIso: string, endIso: string): number {
  const diff = Math.round(
    (parseUtcDate(endIso).getTime() - parseUtcDate(startIso).getTime()) / DAY_MS
  );
  return diff >= 0 ? diff + 1 : 0;
}

export function findNextDayMilestone(
  currentDays: number,
  todayIso: string
): NextMilestoneTarget | null {
  const next =
    LOVE_MILESTONES.find((m) => m > currentDays) ??
    Math.ceil((currentDays + 1) / 500) * 500;
  const daysRemaining = next - currentDays;
  return {
    targetDays: next,
    daysRemaining,
    targetDateIso: addDaysIso(todayIso, daysRemaining),
  };
}

export function computeJourneyCounters(
  settings: CoupleSettings,
  todayIso: string
): JourneyCounters {
  const metDays = settings.metDate
    ? daysBetweenCalendarDates(settings.metDate, todayIso)
    : null;
  const datingDays = settings.datingStartDate
    ? daysBetweenCalendarDates(settings.datingStartDate, todayIso)
    : null;
  const engagedDays = settings.engagedDate
    ? daysBetweenCalendarDates(settings.engagedDate, todayIso)
    : null;
  const marriedDays = settings.marriedDate
    ? daysBetweenCalendarDates(settings.marriedDate, todayIso)
    : null;

  return {
    metDays,
    datingDays,
    engagedDays,
    marriedDays,
    nextLoveMilestone:
      datingDays && datingDays > 0
        ? findNextDayMilestone(datingDays, todayIso)
        : null,
  };
}
```

Write `src/modules/journey/reminders.ts`:

```ts
import { canViewVisibility } from "@/modules/auth/privacy";
import type { CoupleRole } from "@/modules/auth/types";
import { computeJourneyCounters } from "./counters";
import type { CoupleSettings, Milestone, ReminderItem } from "./types";

const WINDOW_DAYS = 14;

function parseMonthDay(iso: string): { month: number; day: number } {
  const [, m, d] = iso.split("-").map(Number);
  return { month: m, day: d };
}

function diffDaysSigned(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

function nextAnnualOccurrence(originIso: string, todayIso: string): string {
  const todayYear = Number(todayIso.slice(0, 4));
  const { month, day } = parseMonthDay(originIso);
  const pad = (n: number) => String(n).padStart(2, "0");
  const candidate = `${todayYear}-${pad(month)}-${pad(day)}`;
  if (diffDaysSigned(todayIso, candidate) >= 0) return candidate;
  return `${todayYear + 1}-${pad(month)}-${pad(day)}`;
}

export function buildPhase1Reminders(input: {
  settings: CoupleSettings | null;
  milestones: Milestone[];
  todayIso: string;
  role: CoupleRole;
  curtainEnabled: boolean;
}): ReminderItem[] {
  const { settings, milestones, todayIso, role, curtainEnabled } = input;
  const reminders: ReminderItem[] = [];

  if (settings?.partnerBirthday) {
    const nextBday = nextAnnualOccurrence(settings.partnerBirthday, todayIso);
    const daysUntil = diffDaysSigned(todayIso, nextBday);
    if (daysUntil >= 0 && daysUntil <= WINDOW_DAYS) {
      reminders.push({
        id: "birthday",
        kind: "birthday",
        title: "Sinh nhật của cô ấy",
        subtitle: daysUntil === 0 ? "Hôm nay là sinh nhật!" : `Còn ${daysUntil} ngày nữa`,
        dateIso: nextBday,
        daysUntil,
        visibility: "shared",
      });
    }
  }

  if (settings) {
    const counters = computeJourneyCounters(settings, todayIso);
    if (
      counters.nextLoveMilestone &&
      counters.nextLoveMilestone.daysRemaining <= WINDOW_DAYS
    ) {
      const target = counters.nextLoveMilestone;
      reminders.push({
        id: `love-days-${target.targetDays}`,
        kind: "love_days",
        title: `Kỷ niệm ${target.targetDays} ngày yêu`,
        subtitle: `Còn ${target.daysRemaining} ngày nữa`,
        dateIso: target.targetDateIso,
        daysUntil: target.daysRemaining,
        visibility: "shared",
      });
    }
  }

  for (const m of milestones) {
    if (!canViewVisibility(role, m.visibility, curtainEnabled)) continue;
    const targetIso = m.isAnnualRecurring
      ? nextAnnualOccurrence(m.eventDate, todayIso)
      : m.eventDate;
    const daysUntil = diffDaysSigned(todayIso, targetIso);
    if (daysUntil >= 0 && daysUntil <= WINDOW_DAYS) {
      reminders.push({
        id: `milestone-${m.id}`,
        kind: "milestone",
        title: m.title,
        subtitle: daysUntil === 0 ? "Diễn ra hôm nay" : `Còn ${daysUntil} ngày nữa`,
        dateIso: targetIso,
        daysUntil,
        visibility: m.visibility,
      });
    }
  }

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil);
}
```

- [ ] **Step 4: Run tests to verify all pass**

Run: `npx vitest run tests/modules/journey/`
Expected: PASS (all 3 test files green).

- [ ] **Step 5: Commit Task 4**

```powershell
git add src/modules/journey/types.ts src/modules/journey/schemas.ts src/modules/journey/counters.ts src/modules/journey/reminders.ts tests/modules/journey/
git commit -m "feat(journey): add day counters, 14-day reminders, and zod schemas"
```

---

### Task 5: Journey Queries & Server Actions

**Files:**
- Create: `src/modules/journey/queries.ts`, `src/modules/journey/actions.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient()`, `coupleSettingsSchema`, `chapterSchema`, `milestoneSchema`
- Produces: `getJourneySnapshot()`, `saveCoupleSettingsAction(formData)`, `createChapterAction(formData)`, `setActiveChapterAction(chapterId)`, `createMilestoneAction(formData)`, `deleteMilestoneAction(id)`

- [ ] **Step 1: Write `src/modules/journey/queries.ts`**

```ts
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Chapter, CoupleSettings, Milestone } from "./types";

export async function getJourneySnapshot(): Promise<{
  settings: CoupleSettings | null;
  chapters: Chapter[];
  milestones: Milestone[];
}> {
  const supabase = await createServerSupabaseClient();

  const [settingsRes, chaptersRes, milestonesRes] = await Promise.all([
    supabase.from("couple_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("chapters")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("start_date", { ascending: true }),
    supabase
      .from("milestones")
      .select("*")
      .order("event_date", { ascending: false }),
  ]);

  const settings: CoupleSettings | null = settingsRes.data
    ? {
        id: settingsRes.data.id,
        spaceTitle: settingsRes.data.space_title,
        metDate: settingsRes.data.met_date,
        datingStartDate: settingsRes.data.dating_start_date,
        engagedDate: settingsRes.data.engaged_date,
        marriedDate: settingsRes.data.married_date,
        partnerBirthday: settingsRes.data.partner_birthday,
        activeChapterId: settingsRes.data.active_chapter_id,
      }
    : null;

  const chapters: Chapter[] = (chaptersRes.data ?? []).map((row) => ({
    id: row.id,
    stage: row.stage,
    title: row.title,
    subtitle: row.subtitle,
    startDate: row.start_date,
    endDate: row.end_date,
    coverMediaPath: row.cover_media_path,
    sortOrder: row.sort_order,
  }));

  const milestones: Milestone[] = (milestonesRes.data ?? []).map((row) => ({
    id: row.id,
    chapterId: row.chapter_id,
    title: row.title,
    eventDate: row.event_date,
    description: row.description,
    isAnnualRecurring: row.is_annual_recurring,
    visibility: row.visibility,
    createdBy: row.created_by,
  }));

  return { settings, chapters, milestones };
}
```

- [ ] **Step 2: Write `src/modules/journey/actions.ts`**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { chapterSchema, coupleSettingsSchema, milestoneSchema } from "./schemas";

export async function saveCoupleSettingsAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = coupleSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("couple_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  const row = {
    space_title: parsed.data.spaceTitle,
    met_date: parsed.data.metDate,
    dating_start_date: parsed.data.datingStartDate,
    engaged_date: parsed.data.engagedDate,
    married_date: parsed.data.marriedDate,
    partner_birthday: parsed.data.partnerBirthday,
    active_chapter_id: parsed.data.activeChapterId ?? null,
  };

  const { error } = existing
    ? await supabase.from("couple_settings").update(row).eq("id", existing.id)
    : await supabase.from("couple_settings").insert(row);

  if (error) return { error: "Không thể lưu cài đặt hành trình." };

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  return {};
}

export async function createChapterAction(
  payload: unknown
): Promise<{ error?: string; chapterId?: string }> {
  const parsed = chapterSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu chương không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const { count } = await supabase
    .from("chapters")
    .select("id", { count: "exact", head: true });

  const { data, error } = await supabase
    .from("chapters")
    .insert({
      stage: parsed.data.stage,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle ?? null,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      sort_order: count ?? 0,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: "Không thể tạo Chương mới (chỉ chủ sở hữu mới có quyền)." };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  return { chapterId: data.id };
}

export async function setActiveChapterAction(
  chapterId: string
): Promise<{ error?: string }> {
  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("couple_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (!existing) return { error: "Vui lòng thiết lập hành trình trước." };

  const { error } = await supabase
    .from("couple_settings")
    .update({ active_chapter_id: chapterId })
    .eq("id", existing.id);

  if (error) return { error: "Không thể cập nhật Chương hiện tại." };
  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath("/settings");
  return {};
}

export async function createMilestoneAction(
  payload: unknown
): Promise<{ error?: string }> {
  const parsed = milestoneSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu cột mốc không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { error } = await supabase.from("milestones").insert({
    chapter_id: parsed.data.chapterId ?? null,
    title: parsed.data.title,
    event_date: parsed.data.eventDate,
    description: parsed.data.description ?? null,
    is_annual_recurring: parsed.data.isAnnualRecurring,
    visibility: parsed.data.visibility,
    created_by: user.id,
  });

  if (error) return { error: "Không thể tạo cột mốc." };

  revalidatePath("/");
  revalidatePath("/timeline");
  return {};
}

export async function deleteMilestoneAction(id: string): Promise<{ error?: string }> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from("milestones").delete().eq("id", id);
  if (error) return { error: "Không thể xóa cột mốc này." };
  revalidatePath("/");
  revalidatePath("/timeline");
  return {};
}
```

- [ ] **Step 3: Type-check & commit**

Run: `npx tsc --noEmit`
Expected: 0 errors.

```powershell
git add src/modules/journey/queries.ts src/modules/journey/actions.ts
git commit -m "feat(journey): add server queries and actions for settings, chapters, milestones"
```

---

### Task 6: Memories Domain — Schemas, Draft Persistence, MediaStorage Adapter & WebP Compression

**Files:**
- Create: `src/modules/memories/types.ts`, `src/modules/memories/schemas.ts`, `src/modules/memories/draft.ts`, `src/modules/memories/image-compression.ts`
- Create: `src/modules/memories/storage/types.ts`, `src/modules/memories/storage/supabase-adapter.ts`
- Test: `tests/modules/memories/schemas.test.ts`, `tests/modules/memories/draft.test.ts`

**Interfaces:**
- Produces:
  - `MediaStorageAdapter` (`uploadImage`, `getSignedUrl`, `deleteMedia`)
  - `SupabaseStorageAdapter`
  - `compressImageToWebp(file: File, maxWidth?: number, quality?: number): Promise<File>`
  - `saveMemoryDraft(draft: MemoryDraft): void`, `loadMemoryDraft(): MemoryDraft | null`, `clearMemoryDraft(): void`
  - `createMemorySchema`

- [ ] **Step 1: Write failing tests in `tests/modules/memories/schemas.test.ts` and `draft.test.ts`**

Write `tests/modules/memories/schemas.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createMemorySchema } from "@/modules/memories/schemas";

describe("createMemorySchema", () => {
  it("accepts valid memory with image and video_link media", () => {
    const res = createMemorySchema.safeParse({
      title: "Buổi cà phê đầu tiên",
      content: "Trời mưa nhẹ, hai đứa ngồi nói chuyện suốt 3 tiếng.",
      happenedAt: "2025-05-12T19:30:00+07:00",
      locationName: "Quán quen đường Nguyễn Du",
      mood: "romantic",
      tags: ["cà phê", "mưa"],
      visibility: "shared",
      media: [
        { mediaType: "image", storagePath: "u1/123.webp", caption: "Ly bạc xỉu" },
        { mediaType: "video_link", externalUrl: "https://youtu.be/dQw4w9WgXcQ", caption: "Clip ngắn" },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("rejects empty title or content", () => {
    const res = createMemorySchema.safeParse({
      title: "",
      content: "",
      happenedAt: "2025-05-12T19:30",
    });
    expect(res.success).toBe(false);
  });
});
```

Write `tests/modules/memories/draft.test.ts`:

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { clearMemoryDraft, loadMemoryDraft, saveMemoryDraft } from "@/modules/memories/draft";

describe("memory draft persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves, loads, and clears draft cleanly", () => {
    saveMemoryDraft({
      title: "Đi dạo Hồ Tây",
      content: "Gió mát cực kỳ",
      happenedAt: "2026-11-29T20:00",
      locationName: "Hồ Tây",
      mood: "cozy",
      visibility: "shared",
      chapterId: null,
      updatedAt: 1000,
    });

    const loaded = loadMemoryDraft();
    expect(loaded?.title).toBe("Đi dạo Hồ Tây");
    expect(loaded?.content).toBe("Gió mát cực kỳ");

    clearMemoryDraft();
    expect(loadMemoryDraft()).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to confirm failure**

Run: `npx vitest run tests/modules/memories/`
Expected: FAIL because files do not exist yet.

- [ ] **Step 3: Implement `types.ts`, `schemas.ts`, `draft.ts`, `image-compression.ts`, and `storage/*`**

Write `src/modules/memories/types.ts`:

```ts
import type { PrivacyVisibility } from "@/modules/auth/types";

export type MemoryMood = "happy" | "romantic" | "cozy" | "emotional" | "funny";

export interface MemoryMedia {
  id: string;
  memoryId: string;
  mediaType: "image" | "video_link";
  storagePath: string | null;
  signedUrl: string | null;
  externalUrl: string | null;
  caption: string | null;
  sortOrder: number;
}

export interface Memory {
  id: string;
  chapterId: string | null;
  title: string;
  content: string;
  happenedAt: string;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  mood: MemoryMood | null;
  tags: string[];
  visibility: PrivacyVisibility;
  createdBy: string;
}

export interface MemoryWithMedia extends Memory {
  media: MemoryMedia[];
}

export interface MemoryDraft {
  title: string;
  content: string;
  happenedAt: string;
  locationName: string;
  mood: MemoryMood | "";
  visibility: PrivacyVisibility;
  chapterId: string | null;
  updatedAt: number;
}
```

Write `src/modules/memories/schemas.ts`:

```ts
import { z } from "zod";

export const mediaInputSchema = z
  .object({
    mediaType: z.enum(["image", "video_link"]),
    storagePath: z.string().trim().optional().nullable(),
    externalUrl: z.string().trim().url("Link video không hợp lệ.").optional().nullable(),
    caption: z.string().trim().max(180).optional().nullable(),
  })
  .refine(
    (m) =>
      (m.mediaType === "image" && Boolean(m.storagePath)) ||
      (m.mediaType === "video_link" && Boolean(m.externalUrl)),
    { message: "Thiếu đường dẫn ảnh hoặc link video." }
  );

export const createMemorySchema = z.object({
  chapterId: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề kỷ niệm."),
  content: z.string().trim().min(1, "Vui lòng viết vài dòng lưu giữ kỷ niệm."),
  happenedAt: z.string().min(1, "Vui lòng chọn thời gian."),
  locationName: z.string().trim().optional().nullable(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  mood: z.enum(["happy", "romantic", "cozy", "emotional", "funny"]).optional().nullable(),
  tags: z.array(z.string().trim()).default([]),
  visibility: z.enum(["shared", "owner_only"]).default("shared"),
  media: z.array(mediaInputSchema).default([]),
});
```

Write `src/modules/memories/draft.ts`:

```ts
import type { MemoryDraft } from "./types";

const DRAFT_KEY = "draft_memory";

export function saveMemoryDraft(draft: MemoryDraft): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function loadMemoryDraft(): MemoryDraft | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as MemoryDraft;
  } catch {
    return null;
  }
}

export function clearMemoryDraft(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(DRAFT_KEY);
}
```

Write `src/modules/memories/image-compression.ts`:

```ts
export async function compressImageToWebp(
  file: File,
  maxWidth = 1600,
  quality = 0.82
): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const targetWidth = Math.round(bitmap.width * scale);
  const targetHeight = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", quality)
  );

  if (!blob) return file;

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return new File([blob], `${baseName}.webp`, { type: "image/webp" });
}
```

Write `src/modules/memories/storage/types.ts`:

```ts
export interface MediaStorageAdapter {
  uploadImage(file: File, pathPrefix: string): Promise<{ storagePath: string }>;
  getSignedUrls(paths: string[], expiresInSeconds?: number): Promise<Record<string, string>>;
  deleteMedia(paths: string[]): Promise<void>;
}
```

Write `src/modules/memories/storage/supabase-adapter.ts`:

```ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MediaStorageAdapter } from "./types";

const BUCKET = "memories-media";

export class SupabaseStorageAdapter implements MediaStorageAdapter {
  constructor(private readonly supabase: SupabaseClient) {}

  async uploadImage(file: File, pathPrefix: string): Promise<{ storagePath: string }> {
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}.webp`;
    const storagePath = `${pathPrefix}/${uniqueName}`;

    const { error } = await this.supabase.storage
      .from(BUCKET)
      .upload(storagePath, file, {
        contentType: file.type || "image/webp",
        upsert: false,
      });

    if (error) {
      throw new Error(`Tải ảnh thất bại: ${error.message}`);
    }
    return { storagePath };
  }

  async getSignedUrls(
    paths: string[],
    expiresInSeconds = 3600
  ): Promise<Record<string, string>> {
    if (paths.length === 0) return {};
    const { data, error } = await this.supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, expiresInSeconds);

    if (error || !data) return {};

    const result: Record<string, string> = {};
    for (const item of data) {
      if (item.path && item.signedUrl) {
        result[item.path] = item.signedUrl;
      }
    }
    return result;
  }

  async deleteMedia(paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    await this.supabase.storage.from(BUCKET).remove(paths);
  }
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/modules/memories/`
Expected: PASS (all tests in `schemas.test.ts` and `draft.test.ts` green).

- [ ] **Step 5: Commit Task 6**

```powershell
git add src/modules/memories/types.ts src/modules/memories/schemas.ts src/modules/memories/draft.ts src/modules/memories/image-compression.ts src/modules/memories/storage tests/modules/memories
git commit -m "feat(memories): add schemas, local draft store, WebP compression, and storage adapter"
```

---

### Task 7: Memories Queries & Server Actions

**Files:**
- Create: `src/modules/memories/queries.ts`, `src/modules/memories/actions.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient()`, `SupabaseStorageAdapter`, `createMemorySchema`
- Produces: `listMemories({ chapterId?, mood?, query? })`, `getMemoryById(id)`, `createMemoryAction(payload)`, `deleteMemoryAction(id)`

- [ ] **Step 1: Write `src/modules/memories/queries.ts`**

```ts
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SupabaseStorageAdapter } from "./storage/supabase-adapter";
import type { MemoryMedia, MemoryWithMedia } from "./types";

interface RawMediaRow {
  id: string;
  memory_id: string;
  media_type: "image" | "video_link";
  storage_path: string | null;
  external_url: string | null;
  caption: string | null;
  sort_order: number;
}

export async function listMemories(filters?: {
  chapterId?: string;
  mood?: string;
  query?: string;
  limit?: number;
}): Promise<MemoryWithMedia[]> {
  const supabase = await createServerSupabaseClient();
  let q = supabase
    .from("memories")
    .select("*, memory_media(*)")
    .order("happened_at", { ascending: false });

  if (filters?.chapterId) q = q.eq("chapter_id", filters.chapterId);
  if (filters?.mood) q = q.eq("mood", filters.mood);
  if (filters?.query?.trim()) {
    const term = `%${filters.query.trim()}%`;
    q = q.or(`title.ilike.${term},content.ilike.${term},location_name.ilike.${term}`);
  }
  if (filters?.limit) q = q.limit(filters.limit);

  const { data, error } = await q;
  if (error || !data) return [];

  const allPaths = data.flatMap((m) =>
    ((m.memory_media ?? []) as RawMediaRow[])
      .map((mm) => mm.storage_path)
      .filter((p): p is string => Boolean(p))
  );

  const storage = new SupabaseStorageAdapter(supabase);
  const signedMap = await storage.getSignedUrls(allPaths);

  return data.map((row) => ({
    id: row.id,
    chapterId: row.chapter_id,
    title: row.title,
    content: row.content,
    happenedAt: row.happened_at,
    locationName: row.location_name,
    latitude: row.latitude,
    longitude: row.longitude,
    mood: row.mood,
    tags: row.tags ?? [],
    visibility: row.visibility,
    createdBy: row.created_by,
    media: ((row.memory_media ?? []) as RawMediaRow[])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map<MemoryMedia>((mm) => ({
        id: mm.id,
        memoryId: mm.memory_id,
        mediaType: mm.media_type,
        storagePath: mm.storage_path,
        signedUrl: mm.storage_path ? (signedMap[mm.storage_path] ?? null) : null,
        externalUrl: mm.external_url,
        caption: mm.caption,
        sortOrder: mm.sort_order,
      })),
  }));
}

export async function getMemoryById(id: string): Promise<MemoryWithMedia | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("memories")
    .select("*, memory_media(*)")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  const rawMedia = (data.memory_media ?? []) as RawMediaRow[];
  const paths = rawMedia
    .map((m) => m.storage_path)
    .filter((p): p is string => Boolean(p));

  const storage = new SupabaseStorageAdapter(supabase);
  const signedMap = await storage.getSignedUrls(paths);

  return {
    id: data.id,
    chapterId: data.chapter_id,
    title: data.title,
    content: data.content,
    happenedAt: data.happened_at,
    locationName: data.location_name,
    latitude: data.latitude,
    longitude: data.longitude,
    mood: data.mood,
    tags: data.tags ?? [],
    visibility: data.visibility,
    createdBy: data.created_by,
    media: rawMedia
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((mm) => ({
        id: mm.id,
        memoryId: mm.memory_id,
        mediaType: mm.media_type,
        storagePath: mm.storage_path,
        signedUrl: mm.storage_path ? (signedMap[mm.storage_path] ?? null) : null,
        externalUrl: mm.external_url,
        caption: mm.caption,
        sortOrder: mm.sort_order,
      })),
  };
}
```

- [ ] **Step 2: Write `src/modules/memories/actions.ts`**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createMemorySchema } from "./schemas";
import { SupabaseStorageAdapter } from "./storage/supabase-adapter";

export async function createMemoryAction(
  payload: unknown
): Promise<{ error?: string; memoryId?: string }> {
  const parsed = createMemorySchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu kỷ niệm không hợp lệ." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Phiên đăng nhập đã hết hạn." };

  const { data: memory, error: memError } = await supabase
    .from("memories")
    .insert({
      chapter_id: parsed.data.chapterId ?? null,
      title: parsed.data.title,
      content: parsed.data.content,
      happened_at: parsed.data.happenedAt,
      location_name: parsed.data.locationName ?? null,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      mood: parsed.data.mood ?? null,
      tags: parsed.data.tags,
      visibility: parsed.data.visibility,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (memError || !memory) {
    return { error: "Không thể lưu kỷ niệm." };
  }

  if (parsed.data.media.length > 0) {
    const mediaRows = parsed.data.media.map((m, idx) => ({
      memory_id: memory.id,
      media_type: m.mediaType,
      storage_path: m.mediaType === "image" ? m.storagePath ?? null : null,
      external_url: m.mediaType === "video_link" ? m.externalUrl ?? null : null,
      caption: m.caption ?? null,
      sort_order: idx,
    }));

    const { error: mediaError } = await supabase
      .from("memory_media")
      .insert(mediaRows);

    if (mediaError) {
      await supabase.from("memories").delete().eq("id", memory.id);
      return { error: "Không thể lưu ảnh đính kèm của kỷ niệm." };
    }
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  return { memoryId: memory.id };
}

export async function deleteMemoryAction(id: string): Promise<{ error?: string }> {
  const supabase = await createServerSupabaseClient();
  const { data: mediaRows } = await supabase
    .from("memory_media")
    .select("storage_path")
    .eq("memory_id", id);

  const { error } = await supabase.from("memories").delete().eq("id", id);
  if (error) return { error: "Không thể xóa kỷ niệm này." };

  const paths = (mediaRows ?? [])
    .map((r) => r.storage_path)
    .filter((p): p is string => Boolean(p));

  if (paths.length > 0) {
    const storage = new SupabaseStorageAdapter(supabase);
    await storage.deleteMedia(paths);
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  return {};
}
```

- [ ] **Step 3: Type-check & commit**

Run: `npx tsc --noEmit`
Expected: 0 errors.

```powershell
git add src/modules/memories/queries.ts src/modules/memories/actions.ts
git commit -m "feat(memories): add memory queries with signed URLs and CRUD actions"
```

---

### Task 8: Editorial UI Primitives, AppShell & Login Page

**Files:**
- Create: `src/components/ui/PaperCard.tsx`, `src/components/ui/VisibilityBadge.tsx`, `src/components/ui/PolaroidCard.tsx`, `src/components/ui/LightboxModal.tsx`
- Create: `src/components/layout/AppShell.tsx`
- Create: `src/app/login/page.tsx`, `src/app/(app)/layout.tsx`

**Interfaces:**
- Consumes: `usePrivacyCurtain()`, `getCurrentMember()`, `signInAction()`, `signOutAction()`
- Produces: Authenticated `(app)` shell with desktop sidebar + mobile bottom bar + Privacy Curtain toggle + Quick Add trigger.

- [ ] **Step 1: Create UI primitives**

Write `src/components/ui/PaperCard.tsx`:

```tsx
import type { ReactNode } from "react";

export function PaperCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#EAE0D5] bg-white/95 p-5 shadow-[0_6px_24px_-12px_rgba(45,38,34,0.12)] ${className}`}
    >
      {children}
    </div>
  );
}
```

Write `src/components/ui/VisibilityBadge.tsx`:

```tsx
import { Lock } from "lucide-react";
import type { PrivacyVisibility } from "@/modules/auth/types";

export function VisibilityBadge({ visibility }: { visibility: PrivacyVisibility }) {
  if (visibility !== "owner_only") return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#5C5470]/10 px-2.5 py-0.5 text-xs font-medium text-[#5C5470]">
      <Lock className="h-3 w-3" />
      Riêng tư
    </span>
  );
}
```

Write `src/components/ui/PolaroidCard.tsx`:

```tsx
"use client";

export function PolaroidCard({
  imageUrl,
  caption,
  dateLabel,
  onClick,
}: {
  imageUrl: string;
  caption?: string | null;
  dateLabel?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group block w-full rounded-sm border border-[#EAE0D5] bg-white p-2.5 pb-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3ECE2]">
        <img
          src={imageUrl}
          alt={caption ?? "Ảnh kỷ niệm"}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2 px-1">
        <p className="truncate font-serif-editorial text-sm italic text-[#2D2622]">
          {caption || "Khoảnh khắc đáng nhớ"}
        </p>
        {dateLabel && (
          <span className="shrink-0 text-[11px] text-[#786B63]">{dateLabel}</span>
        )}
      </div>
    </button>
  );
}
```

Write `src/components/ui/LightboxModal.tsx`:

```tsx
"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxImage {
  url: string;
  caption?: string | null;
}

export function LightboxModal({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: {
  images: LightboxImage[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}) {
  if (activeIndex === null || !images[activeIndex]) return null;
  const current = images[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
        aria-label="Đóng ảnh"
      >
        <X className="h-5 w-5" />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((activeIndex - 1 + images.length) % images.length);
            }}
            className="absolute left-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((activeIndex + 1) % images.length);
            }}
            className="absolute right-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Ảnh sau"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <div
        className="max-h-[90vh] max-w-4xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={current.url}
          alt={current.caption ?? "Ảnh kỷ niệm"}
          className="max-h-[78vh] w-auto rounded-lg object-contain"
        />
        {current.caption && (
          <p className="mt-3 font-serif-editorial text-base italic text-white/90">
            {current.caption}
          </p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/components/layout/AppShell.tsx` & `src/app/(app)/layout.tsx`**

Write `src/components/layout/AppShell.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  Eye,
  EyeOff,
  Home,
  LogOut,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { signOutAction } from "@/modules/auth/actions";
import { usePrivacyCurtain } from "@/modules/auth/context";

const NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: Home },
  { href: "/timeline", label: "Hành trình", icon: BookHeart },
  { href: "/memories/new", label: "Ghi kỷ niệm", icon: Plus },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function AppShell({
  spaceTitle,
  children,
}: {
  spaceTitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { member, curtainEnabled, toggleCurtain } = usePrivacyCurtain();

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-20 md:flex md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#EAE0D5] bg-[#FDFBF7] p-5 md:flex">
        <div>
          <Link href="/" className="flex items-center gap-2 text-[#C86D5B]">
            <Sparkles className="h-5 w-5" />
            <span className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
              {spaceTitle}
            </span>
          </Link>
          <p className="mt-1 text-xs text-[#786B63]">
            Xin chào, <span className="font-medium text-[#2D2622]">{member.displayName}</span>
          </p>

          <nav className="mt-8 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#C86D5B]/12 text-[#C86D5B]"
                      : "text-[#786B63] hover:bg-[#F3ECE2] hover:text-[#2D2622]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#EAE0D5] pt-4">
          {member.role === "owner" && (
            <button
              type="button"
              onClick={toggleCurtain}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                curtainEnabled
                  ? "bg-[#5C5470] text-white"
                  : "bg-[#5C5470]/10 text-[#5C5470] hover:bg-[#5C5470]/20"
              }`}
            >
              <span className="flex items-center gap-2">
                {curtainEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {curtainEnabled ? "Đang ẩn riêng tư" : "Hiện mục riêng tư"}
              </span>
            </button>
          )}
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#786B63] hover:bg-[#F3ECE2] hover:text-[#2D2622]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#EAE0D5] bg-[#FAF6F0]/95 px-4 py-3 backdrop-blur md:hidden">
          <Link href="/" className="font-serif-editorial text-base font-semibold text-[#2D2622]">
            {spaceTitle}
          </Link>
          {member.role === "owner" && (
            <button
              type="button"
              onClick={toggleCurtain}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                curtainEnabled
                  ? "bg-[#5C5470] text-white"
                  : "bg-[#5C5470]/10 text-[#5C5470]"
              }`}
            >
              {curtainEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {curtainEnabled ? "Đang ẩn" : "Riêng tư"}
            </button>
          )}
        </header>

        <main className="mx-auto max-w-[1080px] p-4 md:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#EAE0D5] bg-[#FDFBF7]/95 py-2 backdrop-blur md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${
                active ? "text-[#C86D5B]" : "text-[#786B63]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
```

Write `src/app/(app)/layout.tsx`:

```tsx
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentMember } from "@/modules/auth/actions";
import { PrivacyCurtainProvider } from "@/modules/auth/context";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/login");
  }

  const { settings } = await getJourneySnapshot();
  const spaceTitle = settings?.spaceTitle ?? "Hành trình của chúng mình";

  return (
    <PrivacyCurtainProvider member={member}>
      <AppShell spaceTitle={spaceTitle}>{children}</AppShell>
    </PrivacyCurtainProvider>
  );
}
```

- [ ] **Step 3: Create `src/app/login/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import { HeartHandshake } from "lucide-react";
import { signInAction } from "@/modules/auth/actions";
import { PaperCard } from "@/components/ui/PaperCard";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const res = await signInAction(formData);
    if (res?.error) {
      setError(res.error);
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF6F0] p-4">
      <PaperCard className="w-full max-w-md p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#C86D5B]/12 text-[#C86D5B]">
            <HeartHandshake className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2D2622]">
            Hành Trình Của Chúng Mình
          </h1>
          <p className="mt-1 text-sm text-[#786B63]">
            Không gian riêng tư dành cho hai người
          </p>
        </div>

        <form action={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#2D2622]">
              Email
            </label>
            <input
              name="email"
              type="email"
              required
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#C86D5B]"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2D2622]">
              Mật khẩu
            </label>
            <input
              name="password"
              type="password"
              required
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#C86D5B]"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-[#C86D5B] py-2.5 text-sm font-semibold text-white transition hover:bg-[#B35A49] disabled:opacity-60"
          >
            {pending ? "Đang mở cửa..." : "Vào không gian của chúng mình"}
          </button>
        </form>
      </PaperCard>
    </div>
  );
}
```

- [ ] **Step 4: Type-check & commit**

Run: `npx tsc --noEmit`
Expected: 0 errors.

```powershell
git add src/components/ui src/components/layout src/app/login "src/app/(app)/layout.tsx"
git commit -m "feat(ui): add Warm Editorial UI primitives, AppShell, and login page"
```

---

### Task 9: Dashboard Page (`/`), Onboarding Card, Day Counters & Reminders Panel

**Files:**
- Create: `src/components/journey/OnboardingCard.tsx`, `src/components/journey/DayCountersHero.tsx`, `src/components/journey/RemindersPanel.tsx`
- Create: `src/app/(app)/page.tsx`

**Interfaces:**
- Consumes: `getJourneySnapshot()`, `listMemories({ limit: 6 })`, `computeJourneyCounters()`, `buildPhase1Reminders()`, `usePrivacyCurtain()`, `saveCoupleSettingsAction()`, `createChapterAction()`
- Produces: Home Dashboard at `/` with Onboarding fallback if `settings === null`, Day Counters, 14-day Reminders (respecting Privacy Curtain), and Recent Polaroid Memories.

- [ ] **Step 1: Create `src/components/journey/OnboardingCard.tsx`**

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PaperCard } from "@/components/ui/PaperCard";
import { createChapterAction, saveCoupleSettingsAction, setActiveChapterAction } from "@/modules/journey/actions";

export function OnboardingCard() {
  const router = useRouter();
  const [spaceTitle, setSpaceTitle] = useState("Hành trình của chúng mình");
  const [metDate, setMetDate] = useState("");
  const [datingStartDate, setDatingStartDate] = useState("");
  const [partnerBirthday, setPartnerBirthday] = useState("");
  const [chapterTitle, setChapterTitle] = useState("Chương 1: Những ngày đầu yêu");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const settingsRes = await saveCoupleSettingsAction({
      spaceTitle,
      metDate: metDate || null,
      datingStartDate: datingStartDate || null,
      partnerBirthday: partnerBirthday || null,
    });
    if (settingsRes.error) {
      setError(settingsRes.error);
      setPending(false);
      return;
    }

    const startDate = datingStartDate || metDate || new Date().toISOString().slice(0, 10);
    const chapRes = await createChapterAction({
      stage: datingStartDate ? "dating" : "getting_to_know",
      title: chapterTitle,
      startDate,
    });

    if (chapRes.chapterId) {
      await setActiveChapterAction(chapRes.chapterId);
    }

    setPending(false);
    router.refresh();
  }

  return (
    <PaperCard className="border-[#C86D5B]/30 bg-white">
      <h2 className="font-serif-editorial text-xl font-semibold text-[#2D2622]">
        Chào mừng hai bạn bắt đầu cuốn nhật ký hành trình
      </h2>
      <p className="mt-1 text-sm text-[#786B63]">
        Thiết lập nhanh các ngày dấu mốc và Chương đầu tiên để bộ đếm ngày hoạt động.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium">Tên không gian của hai bạn</label>
          <input
            value={spaceTitle}
            onChange={(e) => setSpaceTitle(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Ngày mới quen / lần đầu gặp</label>
          <input
            type="date"
            value={metDate}
            onChange={(e) => setMetDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Ngày chính thức yêu</label>
          <input
            type="date"
            value={datingStartDate}
            onChange={(e) => setDatingStartDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Sinh nhật cô ấy</label>
          <input
            type="date"
            value={partnerBirthday}
            onChange={(e) => setPartnerBirthday(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Tên Chương hiện tại</label>
          <input
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>

        {error && (
          <p className="md:col-span-2 text-sm text-[#C86D5B]">{error}</p>
        )}

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[#C86D5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
          >
            {pending ? "Đang khởi tạo..." : "Bắt đầu lưu giữ hành trình"}
          </button>
        </div>
      </form>
    </PaperCard>
  );
}
```

- [ ] **Step 2: Create `DayCountersHero.tsx` and `RemindersPanel.tsx`**

Write `src/components/journey/DayCountersHero.tsx`:

```tsx
import Link from "next/link";
import { CalendarHeart, Plus } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import type { Chapter, JourneyCounters } from "@/modules/journey/types";

const STAGE_LABELS: Record<Chapter["stage"], string> = {
  getting_to_know: "Mới quen",
  dating: "Đang yêu",
  engaged: "Đính hôn",
  married: "Về chung một nhà",
  custom: "Chương đặc biệt",
};

export function DayCountersHero({
  activeChapter,
  counters,
}: {
  activeChapter: Chapter | null;
  counters: JourneyCounters;
}) {
  return (
    <PaperCard className="bg-gradient-to-br from-white to-[#FAF3EB]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C49A45]/15 px-3 py-1 text-xs font-semibold text-[#9C7628]">
            <CalendarHeart className="h-3.5 w-3.5" />
            {activeChapter ? STAGE_LABELS[activeChapter.stage] : "Hành trình tình yêu"}
          </span>
          <h1 className="mt-2 font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
            {activeChapter?.title ?? "Từng ngày bên nhau"}
          </h1>
          {activeChapter?.subtitle && (
            <p className="mt-1 text-sm text-[#786B63]">{activeChapter.subtitle}</p>
          )}
        </div>

        <Link
          href="/memories/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#C86D5B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B35A49]"
        >
          <Plus className="h-4 w-4" />
          Ghi kỷ niệm mới
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {counters.datingDays !== null && (
          <div className="rounded-xl border border-[#EAE0D5] bg-white p-4">
            <p className="text-xs text-[#786B63]">Ngày chính thức yêu</p>
            <p className="mt-1 font-serif-editorial text-3xl font-bold text-[#C86D5B]">
              {counters.datingDays}
              <span className="ml-1 text-sm font-normal text-[#786B63]">ngày</span>
            </p>
          </div>
        )}

        {counters.metDays !== null && (
          <div className="rounded-xl border border-[#EAE0D5] bg-white p-4">
            <p className="text-xs text-[#786B63]">Từ ngày đầu gặp gỡ</p>
            <p className="mt-1 font-serif-editorial text-3xl font-bold text-[#2D2622]">
              {counters.metDays}
              <span className="ml-1 text-sm font-normal text-[#786B63]">ngày</span>
            </p>
          </div>
        )}

        {counters.nextLoveMilestone && (
          <div className="col-span-2 rounded-xl border border-[#EAE0D5] bg-white p-4 sm:col-span-1">
            <p className="text-xs text-[#786B63]">Cột mốc tiếp theo</p>
            <p className="mt-1 font-serif-editorial text-xl font-semibold text-[#C49A45]">
              {counters.nextLoveMilestone.targetDays} ngày yêu
            </p>
            <p className="text-xs text-[#786B63]">
              Còn {counters.nextLoveMilestone.daysRemaining} ngày ({counters.nextLoveMilestone.targetDateIso})
            </p>
          </div>
        )}
      </div>
    </PaperCard>
  );
}
```

Write `src/components/journey/RemindersPanel.tsx`:

```tsx
"use client";

import { Bell } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { buildPhase1Reminders } from "@/modules/journey/reminders";
import type { CoupleSettings, Milestone } from "@/modules/journey/types";

export function RemindersPanel({
  settings,
  milestones,
  todayIso,
}: {
  settings: CoupleSettings | null;
  milestones: Milestone[];
  todayIso: string;
}) {
  const { member, curtainEnabled } = usePrivacyCurtain();
  const reminders = buildPhase1Reminders({
    settings,
    milestones,
    todayIso,
    role: member.role,
    curtainEnabled,
  });

  return (
    <PaperCard>
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-[#C86D5B]" />
        <h2 className="font-serif-editorial text-lg font-semibold">
          Sắp tới trong 14 ngày
        </h2>
      </div>

      {reminders.length === 0 ? (
        <p className="mt-3 text-sm text-[#786B63]">
          Chưa có cột mốc hay dịp đặc biệt nào trong 14 ngày tới.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {reminders.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-2.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#2D2622]">
                    {item.title}
                  </span>
                  <VisibilityBadge visibility={item.visibility} />
                </div>
                <p className="text-xs text-[#786B63]">{item.subtitle}</p>
              </div>
              <span className="shrink-0 text-xs font-medium text-[#C86D5B]">
                {item.dateIso}
              </span>
            </li>
          ))}
        </ul>
      )}
    </PaperCard>
  );
}
```

- [ ] **Step 3: Create Dashboard recent memories client list & `src/app/(app)/page.tsx`**

Write `src/components/memories/RecentMemoriesGrid.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import type { MemoryWithMedia } from "@/modules/memories/types";
import { PaperCard } from "@/components/ui/PaperCard";
import { PolaroidCard } from "@/components/ui/PolaroidCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";

export function RecentMemoriesGrid({ memories }: { memories: MemoryWithMedia[] }) {
  const { member, curtainEnabled } = usePrivacyCurtain();
  const visibleMemories = filterByPrivacyCurtain(memories, member.role, curtainEnabled);

  if (visibleMemories.length === 0) {
    return (
      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Kỷ niệm gần đây</h2>
        <p className="mt-2 text-sm text-[#786B63]">
          Chưa có kỷ niệm nào được ghi lại. Hãy bấm &ldquo;Ghi kỷ niệm mới&rdquo; để lưu khoảnh khắc đầu tiên!
        </p>
      </PaperCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif-editorial text-xl font-semibold">Kỷ niệm gần đây</h2>
        <Link href="/timeline" className="text-sm font-medium text-[#C86D5B] hover:underline">
          Xem toàn bộ hành trình →
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMemories.map((mem) => {
          const cover = mem.media.find((m) => m.mediaType === "image" && m.signedUrl);
          const dateLabel = mem.happenedAt.slice(0, 10);

          return (
            <Link key={mem.id} href={`/memories/${mem.id}`} className="block">
              {cover?.signedUrl ? (
                <PolaroidCard
                  imageUrl={cover.signedUrl}
                  caption={mem.title}
                  dateLabel={dateLabel}
                />
              ) : (
                <PaperCard className="h-full transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#786B63]">{dateLabel}</span>
                    <VisibilityBadge visibility={mem.visibility} />
                  </div>
                  <h3 className="mt-2 font-serif-editorial text-lg font-semibold text-[#2D2622]">
                    {mem.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-sm text-[#786B63]">{mem.content}</p>
                </PaperCard>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
```

Write `src/app/(app)/page.tsx`:

```tsx
import { DayCountersHero } from "@/components/journey/DayCountersHero";
import { OnboardingCard } from "@/components/journey/OnboardingCard";
import { RemindersPanel } from "@/components/journey/RemindersPanel";
import { RecentMemoriesGrid } from "@/components/memories/RecentMemoriesGrid";
import { getCurrentMember } from "@/modules/auth/actions";
import { computeJourneyCounters, getTodayIsoVietnam } from "@/modules/journey/counters";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { listMemories } from "@/modules/memories/queries";

export default async function DashboardPage() {
  const [member, journey, recentMemories] = await Promise.all([
    getCurrentMember(),
    getJourneySnapshot(),
    listMemories({ limit: 6 }),
  ]);

  const todayIso = getTodayIsoVietnam();
  const { settings, chapters, milestones } = journey;

  const activeChapter =
    chapters.find((c) => c.id === settings?.activeChapterId) ??
    chapters[chapters.length - 1] ??
    null;

  return (
    <div className="space-y-6">
      {!settings && member?.role === "owner" && <OnboardingCard />}

      {settings && (
        <DayCountersHero
          activeChapter={activeChapter}
          counters={computeJourneyCounters(settings, todayIso)}
        />
      )}

      <RemindersPanel
        settings={settings}
        milestones={milestones}
        todayIso={todayIso}
      />

      <RecentMemoriesGrid memories={recentMemories} />
    </div>
  );
}
```

- [ ] **Step 4: Type-check & commit**

Run: `npx tsc --noEmit`
Expected: 0 errors.

```powershell
git add src/components/journey src/components/memories/RecentMemoriesGrid.tsx "src/app/(app)/page.tsx"
git commit -m "feat(dashboard): add home dashboard with onboarding, day counters, reminders, and recent memories"
```

---

### Task 10: Memory Editor (`/memories/new`), WebP Upload + Retry & Detail Reader (`/memories/[id]`)

**Files:**
- Create: `src/components/memories/MemoryForm.tsx`, `src/components/memories/MemoryDetailClient.tsx`
- Create: `src/app/(app)/memories/new/page.tsx`, `src/app/(app)/memories/[id]/page.tsx`

**Interfaces:**
- Consumes: `compressImageToWebp()`, `SupabaseStorageAdapter`, `saveMemoryDraft()`, `loadMemoryDraft()`, `clearMemoryDraft()`, `createMemoryAction()`, `deleteMemoryAction()`, `LightboxModal`
- Produces: Complete Memory creation flow (with localStorage draft recovery & per-image retry) and Memory detail view with Polaroid gallery + Lightbox.

- [ ] **Step 1: Create `src/components/memories/MemoryForm.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { createClient } from "@/lib/supabase/client";
import { usePrivacyCurtain } from "@/modules/auth/context";
import type { PrivacyVisibility } from "@/modules/auth/types";
import type { Chapter } from "@/modules/journey/types";
import { createMemoryAction } from "@/modules/memories/actions";
import { clearMemoryDraft, loadMemoryDraft, saveMemoryDraft } from "@/modules/memories/draft";
import { compressImageToWebp } from "@/modules/memories/image-compression";
import { SupabaseStorageAdapter } from "@/modules/memories/storage/supabase-adapter";
import type { MemoryMood } from "@/modules/memories/types";

interface PendingImage {
  localId: string;
  file: File;
  previewUrl: string;
  caption: string;
  status: "uploading" | "uploaded" | "error";
  storagePath?: string;
  errorMsg?: string;
}

export function MemoryForm({
  chapters,
  defaultChapterId,
}: {
  chapters: Chapter[];
  defaultChapterId: string | null;
}) {
  const router = useRouter();
  const { member } = usePrivacyCurtain();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [happenedAt, setHappenedAt] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [locationName, setLocationName] = useState("");
  const [mood, setMood] = useState<MemoryMood | "">("romantic");
  const [chapterId, setChapterId] = useState<string>(defaultChapterId ?? "");
  const [visibility, setVisibility] = useState<PrivacyVisibility>("shared");
  const [videoLink, setVideoLink] = useState("");
  const [images, setImages] = useState<PendingImage[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const draft = loadMemoryDraft();
    if (draft) {
      setTitle(draft.title);
      setContent(draft.content);
      setHappenedAt(draft.happenedAt);
      setLocationName(draft.locationName);
      setMood(draft.mood);
      setVisibility(member.role === "owner" ? draft.visibility : "shared");
      if (draft.chapterId) setChapterId(draft.chapterId);
    }
  }, [member.role]);

  useEffect(() => {
    if (!title && !content && !locationName) return;
    saveMemoryDraft({
      title,
      content,
      happenedAt,
      locationName,
      mood,
      visibility,
      chapterId: chapterId || null,
      updatedAt: Date.now(),
    });
  }, [title, content, happenedAt, locationName, mood, visibility, chapterId]);

  async function uploadSingleImage(item: PendingImage) {
    setImages((prev) =>
      prev.map((x) =>
        x.localId === item.localId ? { ...x, status: "uploading", errorMsg: undefined } : x
      )
    );
    try {
      const compressed = await compressImageToWebp(item.file);
      const adapter = new SupabaseStorageAdapter(createClient());
      const { storagePath } = await adapter.uploadImage(compressed, member.userId);
      setImages((prev) =>
        prev.map((x) =>
          x.localId === item.localId
            ? { ...x, status: "uploaded", storagePath }
            : x
        )
      );
    } catch (err) {
      setImages((prev) =>
        prev.map((x) =>
          x.localId === item.localId
            ? {
                ...x,
                status: "error",
                errorMsg: err instanceof Error ? err.message : "Lỗi tải ảnh",
              }
            : x
        )
      );
    }
  }

  function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const newItems: PendingImage[] = files.map((file) => ({
      localId: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      caption: "",
      status: "uploading",
    }));
    setImages((prev) => [...prev, ...newItems]);
    newItems.forEach((item) => {
      void uploadSingleImage(item);
    });
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (images.some((i) => i.status === "uploading")) {
      setError("Đang tải ảnh lên, vui lòng đợi một chút...");
      return;
    }
    if (images.some((i) => i.status === "error")) {
      setError("Có ảnh bị lỗi khi tải lên. Hãy bấm thử lại hoặc xóa ảnh lỗi.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const media = [
      ...images
        .filter((i) => i.storagePath)
        .map((i) => ({
          mediaType: "image" as const,
          storagePath: i.storagePath!,
          caption: i.caption || null,
        })),
      ...(videoLink.trim()
        ? [{ mediaType: "video_link" as const, externalUrl: videoLink.trim(), caption: "Video kỷ niệm" }]
        : []),
    ];

    const res = await createMemoryAction({
      chapterId: chapterId || null,
      title,
      content,
      happenedAt: new Date(happenedAt).toISOString(),
      locationName: locationName || null,
      mood: mood || null,
      tags: [],
      visibility: member.role === "owner" ? visibility : "shared",
      media,
    });

    if (res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    clearMemoryDraft();
    router.push(res.memoryId ? `/memories/${res.memoryId}` : "/timeline");
    router.refresh();
  }

  return (
    <PaperCard>
      <h1 className="font-serif-editorial text-2xl font-semibold">Ghi lại một kỷ niệm</h1>
      <p className="mt-1 text-xs text-[#786B63]">
        Nội dung đang gõ được lưu nháp tự động để tránh mất bài nếu rớt mạng.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Tiêu đề kỷ niệm</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Ví dụ: Buổi tối đi dạo dưới mưa"
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Thời gian</label>
            <input
              type="datetime-local"
              value={happenedAt}
              onChange={(e) => setHappenedAt(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Thuộc Chương</label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">-- Không gắn chương --</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">Địa điểm</label>
            <input
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="Tên quán, con đường, thành phố..."
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Cảm xúc</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as MemoryMood | "")}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm"
            >
              <option value="romantic">Lãng mạn</option>
              <option value="happy">Vui vẻ</option>
              <option value="cozy">Ấm áp / Bình yên</option>
              <option value="funny">Hài hước</option>
              <option value="emotional">Xúc động</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Câu chuyện của hai bạn</label>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            placeholder="Hôm nay có điều gì đáng nhớ, cô ấy đã nói gì hoặc thích món gì..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2.5 text-sm"
          />
        </div>

        {member.role === "owner" && (
          <div>
            <label className="block text-sm font-medium">Quyền riêng tư</label>
            <div className="mt-1.5 flex gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={visibility === "shared"}
                  onChange={() => setVisibility("shared")}
                />
                Chung hai đứa
              </label>
              <label className="flex items-center gap-2 text-sm text-[#5C5470]">
                <input
                  type="radio"
                  checked={visibility === "owner_only"}
                  onChange={() => setVisibility("owner_only")}
                />
                Chỉ mình tôi (Bí mật)
              </label>
            </div>
          </div>
        )}

        {/* Image Uploader */}
        <div>
          <label className="block text-sm font-medium">Ảnh Polaroid (tự nén WebP)</label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C86D5B]/50 bg-[#FAF6F0]/60 px-4 py-4 text-sm font-medium text-[#C86D5B] hover:bg-[#C86D5B]/5">
            <ImagePlus className="h-4 w-4" />
            Chọn ảnh từ máy hoặc điện thoại
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleSelectFiles}
              className="hidden"
            />
          </label>

          {images.length > 0 && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {images.map((img) => (
                <div
                  key={img.localId}
                  className="rounded-xl border border-[#EAE0D5] bg-white p-2.5"
                >
                  <img
                    src={img.previewUrl}
                    alt="Preview"
                    className="h-36 w-full rounded-lg object-cover"
                  />
                  <input
                    value={img.caption}
                    onChange={(e) =>
                      setImages((prev) =>
                        prev.map((x) =>
                          x.localId === img.localId ? { ...x, caption: e.target.value } : x
                        )
                      )
                    }
                    placeholder="Chú thích Polaroid..."
                    className="mt-2 w-full rounded-lg border border-[#EAE0D5] px-2.5 py-1.5 text-xs"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span
                      className={
                        img.status === "error"
                          ? "text-[#C86D5B]"
                          : img.status === "uploaded"
                          ? "text-emerald-700"
                          : "text-[#786B63]"
                      }
                    >
                      {img.status === "uploading" && "Đang nén & tải lên..."}
                      {img.status === "uploaded" && "Đã tải xong"}
                      {img.status === "error" && (img.errorMsg ?? "Lỗi")}
                    </span>

                    <div className="flex items-center gap-2">
                      {img.status === "error" && (
                        <button
                          type="button"
                          onClick={() => void uploadSingleImage(img)}
                          className="inline-flex items-center gap-1 text-[#C86D5B] hover:underline"
                        >
                          <RefreshCw className="h-3 w-3" /> Thử lại
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((x) => x.localId !== img.localId))
                        }
                        className="text-[#786B63] hover:text-[#C86D5B]"
                        aria-label="Xóa ảnh"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium">
            Link Video kỷ niệm (tùy chọn — YouTube Unlisted / Google Drive)
          </label>
          <input
            type="url"
            value={videoLink}
            onChange={(e) => setVideoLink(e.target.value)}
            placeholder="https://youtu.be/..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-[#EAE0D5] px-4 py-2.5 text-sm font-medium text-[#786B63]"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#C86D5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
          >
            {submitting ? "Đang lưu..." : "Lưu kỷ niệm"}
          </button>
        </div>
      </form>
    </PaperCard>
  );
}
```

- [ ] **Step 2: Create `MemoryDetailClient.tsx`, `src/app/(app)/memories/new/page.tsx`, and `src/app/(app)/memories/[id]/page.tsx`**

Write `src/components/memories/MemoryDetailClient.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, MapPin, Trash2 } from "lucide-react";
import { LightboxModal } from "@/components/ui/LightboxModal";
import { PaperCard } from "@/components/ui/PaperCard";
import { PolaroidCard } from "@/components/ui/PolaroidCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { canViewVisibility } from "@/modules/auth/privacy";
import { deleteMemoryAction } from "@/modules/memories/actions";
import type { MemoryWithMedia } from "@/modules/memories/types";

export function MemoryDetailClient({ memory }: { memory: MemoryWithMedia }) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (!canViewVisibility(member.role, memory.visibility, curtainEnabled)) {
    return (
      <PaperCard>
        <p className="text-sm text-[#786B63]">
          Kỷ niệm này đang được ẩn bởi chế độ Riêng tư.
        </p>
      </PaperCard>
    );
  }

  const imageMedia = memory.media.filter((m) => m.mediaType === "image" && m.signedUrl);
  const videoMedia = memory.media.filter((m) => m.mediaType === "video_link" && m.externalUrl);

  async function handleDelete() {
    if (!window.confirm("Bạn có chắc muốn xóa kỷ niệm này không?")) return;
    setDeleting(true);
    await deleteMemoryAction(memory.id);
    router.push("/timeline");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PaperCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#786B63]">
              <span>{new Date(memory.happenedAt).toLocaleString("vi-VN")}</span>
              <VisibilityBadge visibility={memory.visibility} />
            </div>
            <h1 className="mt-2 font-serif-editorial text-2xl font-semibold md:text-3xl">
              {memory.title}
            </h1>
            {memory.locationName && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-sm text-[#786B63]">
                <MapPin className="h-4 w-4 text-[#C86D5B]" />
                {memory.locationName}
              </p>
            )}
          </div>

          {(member.role === "owner" || memory.createdBy === member.userId) && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] px-3 py-1.5 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#C86D5B]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deleting ? "Đang xóa..." : "Xóa"}
            </button>
          )}
        </div>

        <div className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed text-[#2D2622]">
          {memory.content}
        </div>

        {videoMedia.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-[#EAE0D5] pt-4">
            {videoMedia.map((v) => (
              <a
                key={v.id}
                href={v.externalUrl!}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#C86D5B] hover:underline"
              >
                <ExternalLink className="h-4 w-4" />
                Mở video kỷ niệm
              </a>
            ))}
          </div>
        )}
      </PaperCard>

      {imageMedia.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {imageMedia.map((img, idx) => (
            <PolaroidCard
              key={img.id}
              imageUrl={img.signedUrl!}
              caption={img.caption}
              onClick={() => setLightboxIdx(idx)}
            />
          ))}
        </div>
      )}

      <LightboxModal
        images={imageMedia.map((i) => ({ url: i.signedUrl!, caption: i.caption }))}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
}
```

Write `src/app/(app)/memories/new/page.tsx`:

```tsx
import { MemoryForm } from "@/components/memories/MemoryForm";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function NewMemoryPage() {
  const { settings, chapters } = await getJourneySnapshot();
  return (
    <MemoryForm
      chapters={chapters}
      defaultChapterId={settings?.activeChapterId ?? chapters[chapters.length - 1]?.id ?? null}
    />
  );
}
```

Write `src/app/(app)/memories/[id]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { MemoryDetailClient } from "@/components/memories/MemoryDetailClient";
import { getMemoryById } from "@/modules/memories/queries";

export default async function MemoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const memory = await getMemoryById(id);
  if (!memory) notFound();

  return <MemoryDetailClient memory={memory} />;
}
```

- [ ] **Step 3: Type-check & commit**

Run: `npx tsc --noEmit`
Expected: 0 errors.

```powershell
git add src/components/memories/MemoryForm.tsx src/components/memories/MemoryDetailClient.tsx "src/app/(app)/memories"
git commit -m "feat(memories): add memory creation form with WebP upload/retry and detail reader"
```

---

### Task 11: Timeline Page (`/timeline`) & Journey Settings Page (`/settings`)

**Files:**
- Create: `src/components/journey/TimelineView.tsx`, `src/components/journey/SettingsClient.tsx`
- Create: `src/app/(app)/timeline/page.tsx`, `src/app/(app)/settings/page.tsx`

**Interfaces:**
- Consumes: `getJourneySnapshot()`, `listMemories()`, `createChapterAction()`, `setActiveChapterAction()`, `createMilestoneAction()`, `saveCoupleSettingsAction()`, `usePrivacyCurtain()`
- Produces: `/timeline` (Chapter filter, search, Editorial vs Polaroid view toggle, Add Milestone modal/inline form) and `/settings` (Edit journey dates, create/switch active Chapter).

- [ ] **Step 1: Create `src/components/journey/TimelineView.tsx`**

```tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag, Grid, List, Plus, Search } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { PolaroidCard } from "@/components/ui/PolaroidCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import { createMilestoneAction } from "@/modules/journey/actions";
import type { Chapter, Milestone } from "@/modules/journey/types";
import type { MemoryWithMedia } from "@/modules/memories/types";

export function TimelineView({
  chapters,
  milestones,
  memories,
}: {
  chapters: Chapter[];
  milestones: Milestone[];
  memories: MemoryWithMedia[];
}) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();

  const [selectedChapterId, setSelectedChapterId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"editorial" | "polaroid">("editorial");
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);

  const [msTitle, setMsTitle] = useState("");
  const [msDate, setMsDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [msRecurring, setMsRecurring] = useState(true);
  const [msVisibility, setMsVisibility] = useState<"shared" | "owner_only">("shared");

  const visibleMemories = useMemo(() => {
    const allowed = filterByPrivacyCurtain(memories, member.role, curtainEnabled);
    return allowed.filter((m) => {
      if (selectedChapterId !== "all" && m.chapterId !== selectedChapterId) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.content.toLowerCase().includes(q) ||
          (m.locationName ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [memories, member.role, curtainEnabled, selectedChapterId, search]);

  const visibleMilestones = useMemo(() => {
    const allowed = filterByPrivacyCurtain(milestones, member.role, curtainEnabled);
    return allowed.filter(
      (m) => selectedChapterId === "all" || m.chapterId === selectedChapterId
    );
  }, [milestones, member.role, curtainEnabled, selectedChapterId]);

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    const res = await createMilestoneAction({
      chapterId: selectedChapterId === "all" ? null : selectedChapterId,
      title: msTitle,
      eventDate: msDate,
      isAnnualRecurring: msRecurring,
      visibility: member.role === "owner" ? msVisibility : "shared",
    });
    if (!res.error) {
      setMsTitle("");
      setShowMilestoneForm(false);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif-editorial text-2xl font-semibold">Hành trình & Cột mốc</h1>
          <p className="text-sm text-[#786B63]">Lật lại từng trang ký ức theo các Chương</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMilestoneForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm font-medium hover:border-[#C49A45]"
          >
            <Flag className="h-4 w-4 text-[#C49A45]" />
            Thêm cột mốc
          </button>
          <Link
            href="/memories/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C86D5B] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#B35A49]"
          >
            <Plus className="h-4 w-4" />
            Ghi kỷ niệm
          </Link>
        </div>
      </div>

      {showMilestoneForm && (
        <PaperCard>
          <form onSubmit={handleAddMilestone} className="grid gap-3 md:grid-cols-4">
            <input
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              required
              placeholder="Tên cột mốc (vd: Ngày tỏ tình)"
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm md:col-span-2"
            />
            <input
              type="date"
              value={msDate}
              onChange={(e) => setMsDate(e.target.value)}
              required
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#C49A45] px-4 py-2 text-sm font-semibold text-white"
            >
              Lưu cột mốc
            </button>
            <label className="flex items-center gap-2 text-xs text-[#786B63] md:col-span-2">
              <input
                type="checkbox"
                checked={msRecurring}
                onChange={(e) => setMsRecurring(e.target.checked)}
              />
              Nhắc kỷ niệm lặp lại hằng năm
            </label>
            {member.role === "owner" && (
              <label className="flex items-center gap-2 text-xs text-[#5C5470] md:col-span-2">
                <input
                  type="checkbox"
                  checked={msVisibility === "owner_only"}
                  onChange={(e) =>
                    setMsVisibility(e.target.checked ? "owner_only" : "shared")
                  }
                />
                Chỉ mình tôi xem (Riêng tư)
              </label>
            )}
          </form>
        </PaperCard>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedChapterId("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              selectedChapterId === "all"
                ? "bg-[#2D2622] text-white"
                : "border border-[#EAE0D5] bg-white text-[#786B63]"
            }`}
          >
            Tất cả chương
          </button>
          {chapters.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedChapterId(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                selectedChapterId === c.id
                  ? "bg-[#C86D5B] text-white"
                  : "border border-[#EAE0D5] bg-white text-[#786B63]"
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#786B63]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kỷ niệm..."
              className="rounded-xl border border-[#EAE0D5] bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "editorial" ? "polaroid" : "editorial")}
            className="rounded-xl border border-[#EAE0D5] bg-white p-2 text-[#786B63] hover:text-[#2D2622]"
            title="Đổi kiểu hiển thị"
          >
            {viewMode === "editorial" ? <Grid className="h-4 w-4" /> : <List className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Milestones strip */}
      {visibleMilestones.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {visibleMilestones.map((ms) => (
            <div
              key={ms.id}
              className="inline-flex items-center gap-2 rounded-xl border border-[#C49A45]/35 bg-[#C49A45]/10 px-3 py-1.5 text-xs"
            >
              <Flag className="h-3.5 w-3.5 text-[#C49A45]" />
              <span className="font-semibold text-[#2D2622]">{ms.title}</span>
              <span className="text-[#786B63]">{ms.eventDate}</span>
              <VisibilityBadge visibility={ms.visibility} />
            </div>
          ))}
        </div>
      )}

      {/* Memories */}
      {visibleMemories.length === 0 ? (
        <PaperCard>
          <p className="text-sm text-[#786B63]">Chưa có kỷ niệm nào phù hợp bộ lọc.</p>
        </PaperCard>
      ) : viewMode === "polaroid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleMemories.map((mem) => {
            const firstImg = mem.media.find((m) => m.mediaType === "image" && m.signedUrl);
            return (
              <Link key={mem.id} href={`/memories/${mem.id}`}>
                {firstImg?.signedUrl ? (
                  <PolaroidCard
                    imageUrl={firstImg.signedUrl}
                    caption={mem.title}
                    dateLabel={mem.happenedAt.slice(0, 10)}
                  />
                ) : (
                  <PaperCard className="h-full">
                    <p className="text-xs text-[#786B63]">{mem.happenedAt.slice(0, 10)}</p>
                    <h3 className="mt-1 font-serif-editorial text-lg font-semibold">{mem.title}</h3>
                  </PaperCard>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4 border-l-2 border-[#EAE0D5] pl-5">
          {visibleMemories.map((mem) => (
            <Link key={mem.id} href={`/memories/${mem.id}`} className="block">
              <PaperCard className="transition hover:border-[#C86D5B]/50">
                <div className="flex items-center justify-between gap-2 text-xs text-[#786B63]">
                  <span>{new Date(mem.happenedAt).toLocaleDateString("vi-VN")}</span>
                  <VisibilityBadge visibility={mem.visibility} />
                </div>
                <h3 className="mt-1 font-serif-editorial text-xl font-semibold text-[#2D2622]">
                  {mem.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-sm text-[#786B63]">{mem.content}</p>
              </PaperCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create `src/components/journey/SettingsClient.tsx`, `src/app/(app)/timeline/page.tsx`, and `src/app/(app)/settings/page.tsx`**

Write `src/components/journey/SettingsClient.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { usePrivacyCurtain } from "@/modules/auth/context";
import {
  createChapterAction,
  saveCoupleSettingsAction,
  setActiveChapterAction,
} from "@/modules/journey/actions";
import type { Chapter, ChapterStage, CoupleSettings } from "@/modules/journey/types";

export function SettingsClient({
  settings,
  chapters,
}: {
  settings: CoupleSettings | null;
  chapters: Chapter[];
}) {
  const router = useRouter();
  const { member } = usePrivacyCurtain();
  const isOwner = member.role === "owner";

  const [spaceTitle, setSpaceTitle] = useState(
    settings?.spaceTitle ?? "Hành trình của chúng mình"
  );
  const [metDate, setMetDate] = useState(settings?.metDate ?? "");
  const [datingStartDate, setDatingStartDate] = useState(settings?.datingStartDate ?? "");
  const [engagedDate, setEngagedDate] = useState(settings?.engagedDate ?? "");
  const [marriedDate, setMarriedDate] = useState(settings?.marriedDate ?? "");
  const [partnerBirthday, setPartnerBirthday] = useState(settings?.partnerBirthday ?? "");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [newChapTitle, setNewChapTitle] = useState("");
  const [newChapStage, setNewChapStage] = useState<ChapterStage>("dating");
  const [newChapStart, setNewChapStart] = useState(() => new Date().toISOString().slice(0, 10));

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    const res = await saveCoupleSettingsAction({
      spaceTitle,
      metDate: metDate || null,
      datingStartDate: datingStartDate || null,
      engagedDate: engagedDate || null,
      marriedDate: marriedDate || null,
      partnerBirthday: partnerBirthday || null,
      activeChapterId: settings?.activeChapterId ?? null,
    });
    setSavedMsg(res.error ?? "Đã lưu cài đặt hành trình.");
    router.refresh();
  }

  async function handleCreateChapter(e: React.FormEvent) {
    e.preventDefault();
    const res = await createChapterAction({
      stage: newChapStage,
      title: newChapTitle,
      startDate: newChapStart,
    });
    if (res.chapterId) {
      await setActiveChapterAction(res.chapterId);
      setNewChapTitle("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif-editorial text-2xl font-semibold">Cài đặt Hành trình</h1>

      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Các ngày dấu mốc</h2>
        {!isOwner && (
          <p className="mt-1 text-xs text-[#786B63]">
            Chỉ tài khoản chủ sở hữu mới chỉnh sửa được các ngày dấu mốc và Chương.
          </p>
        )}
        <form onSubmit={handleSaveSettings} className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Tên không gian</label>
            <input
              disabled={!isOwner}
              value={spaceTitle}
              onChange={(e) => setSpaceTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Ngày mới quen</label>
            <input
              type="date"
              disabled={!isOwner}
              value={metDate}
              onChange={(e) => setMetDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Ngày chính thức yêu</label>
            <input
              type="date"
              disabled={!isOwner}
              value={datingStartDate}
              onChange={(e) => setDatingStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Ngày đính hôn</label>
            <input
              type="date"
              disabled={!isOwner}
              value={engagedDate}
              onChange={(e) => setEngagedDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Ngày cưới</label>
            <input
              type="date"
              disabled={!isOwner}
              value={marriedDate}
              onChange={(e) => setMarriedDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Sinh nhật cô ấy</label>
            <input
              type="date"
              disabled={!isOwner}
              value={partnerBirthday}
              onChange={(e) => setPartnerBirthday(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          {isOwner && (
            <div className="flex items-end">
              <button
                type="submit"
                className="rounded-xl bg-[#C86D5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#B35A49]"
              >
                Lưu thông tin
              </button>
            </div>
          )}
          {savedMsg && <p className="md:col-span-2 text-sm text-[#C86D5B]">{savedMsg}</p>}
        </form>
      </PaperCard>

      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Các Chương hành trình</h2>
        <div className="mt-3 space-y-2">
          {chapters.map((c) => {
            const active = c.id === settings?.activeChapterId;
            return (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-[#EAE0D5] px-4 py-2.5"
              >
                <div>
                  <p className="text-sm font-semibold">{c.title}</p>
                  <p className="text-xs text-[#786B63]">Bắt đầu: {c.startDate}</p>
                </div>
                {active ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C86D5B]">
                    <CheckCircle2 className="h-4 w-4" /> Chương hiện tại
                  </span>
                ) : (
                  isOwner && (
                    <button
                      type="button"
                      onClick={async () => {
                        await setActiveChapterAction(c.id);
                        router.refresh();
                      }}
                      className="rounded-lg border border-[#EAE0D5] px-3 py-1 text-xs font-medium hover:border-[#C86D5B]"
                    >
                      Đặt làm hiện tại
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>

        {isOwner && (
          <form onSubmit={handleCreateChapter} className="mt-5 grid gap-3 border-t border-[#EAE0D5] pt-4 md:grid-cols-4">
            <select
              value={newChapStage}
              onChange={(e) => setNewChapStage(e.target.value as ChapterStage)}
              className="rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm"
            >
              <option value="getting_to_know">Mới quen</option>
              <option value="dating">Đang yêu</option>
              <option value="engaged">Đính hôn</option>
              <option value="married">Kết hôn</option>
              <option value="custom">Chương riêng</option>
            </select>
            <input
              value={newChapTitle}
              onChange={(e) => setNewChapTitle(e.target.value)}
              required
              placeholder="Tên chương mới..."
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={newChapStart}
              onChange={(e) => setNewChapStart(e.target.value)}
              required
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#2D2622] px-4 py-2 text-sm font-semibold text-white"
            >
              Mở Chương mới
            </button>
          </form>
        )}
      </PaperCard>
    </div>
  );
}
```

Write `src/app/(app)/timeline/page.tsx`:

```tsx
import { TimelineView } from "@/components/journey/TimelineView";
import { getJourneySnapshot } from "@/modules/journey/queries";
import { listMemories } from "@/modules/memories/queries";

export default async function TimelinePage() {
  const [journey, memories] = await Promise.all([
    getJourneySnapshot(),
    listMemories(),
  ]);

  return (
    <TimelineView
      chapters={journey.chapters}
      milestones={journey.milestones}
      memories={memories}
    />
  );
}
```

Write `src/app/(app)/settings/page.tsx`:

```tsx
import { SettingsClient } from "@/components/journey/SettingsClient";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function SettingsPage() {
  const { settings, chapters } = await getJourneySnapshot();
  return <SettingsClient settings={settings} chapters={chapters} />;
}
```

- [ ] **Step 3: Full verification (Vitest, TypeScript, ESLint, Production Build)**

Run:
```powershell
npm test
npx tsc --noEmit
npm run lint
npm run build
```
Expected: All tests pass, 0 TypeScript errors, 0 ESLint errors, and `next build` succeeds cleanly.

- [ ] **Step 4: Commit Task 11**

```powershell
git add src/components/journey/TimelineView.tsx src/components/journey/SettingsClient.tsx "src/app/(app)/timeline" "src/app/(app)/settings"
git commit -m "feat(pages): add timeline and journey settings pages for phase 1"
```

---

### Task 12: Phase 1 Verification & Deployment Readiness Doc

**Files:**
- Create: `docs/superpowers/plans/phase1-setup-checklist.md`

- [ ] **Step 1: Write `docs/superpowers/plans/phase1-setup-checklist.md` documenting Supabase & Vercel setup**

```markdown
# Phase 1 Setup Checklist (Supabase & Vercel)

1. Tạo project mới trên Supabase.
2. Vào **Authentication -> Providers -> Email**: tắt tùy chọn **Allow new users to sign up**.
3. Tạo thủ công 2 user trong **Authentication -> Users** (tài khoản `owner` và `partner`).
4. Chạy file `supabase/migrations/202611290001_phase1_schema_and_rls.sql` trong Supabase SQL Editor.
5. Chèn 2 dòng vào `public.couple_members` theo mẫu trong `supabase/seed.sql` với đúng UUID của 2 user vừa tạo.
6. Copy `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` vào `.env.local` (khi chạy local) và Vercel Environment Variables (khi deploy).
7. Đăng nhập bằng tài khoản `partner` kiểm tra không nhìn thấy bản ghi `visibility = 'owner_only'`.
```

- [ ] **Step 2: Commit checklist**

```powershell
git add docs/superpowers/plans/phase1-setup-checklist.md
git commit -m "docs: add phase 1 Supabase and Vercel setup checklist"
```
