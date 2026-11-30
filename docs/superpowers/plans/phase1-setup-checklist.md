# Phase 1 Setup Checklist (Supabase & Vercel)

1. Tạo project mới trên Supabase.
2. Vào **Authentication -> Providers -> Email**: tắt tùy chọn **Allow new users to sign up**.
3. Tạo thủ công 2 user trong **Authentication -> Users** (tài khoản `owner` và `partner`).
4. Chạy file `supabase/migrations/202611290001_phase1_schema_and_rls.sql` trong Supabase SQL Editor.
5. Chèn 2 dòng vào `public.couple_members` theo mẫu trong `supabase/seed.sql` với đúng UUID của 2 user vừa tạo.
6. Copy `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` vào `.env.local` (khi chạy local) và Vercel Environment Variables (khi deploy).
7. Đăng nhập bằng tài khoản `partner` kiểm tra không nhìn thấy bản ghi `visibility = 'owner_only'`.
