# Phase 2 Setup Checklist (Supabase)

1. Mở **Supabase Dashboard -> SQL Editor -> New query**.
2. Copy toàn bộ nội dung file `supabase/migrations/202612010001_phase2_her_profile_and_gifts.sql` và bấm **Run**.
3. Đẩy code lên GitHub (`git push`) để Vercel tự deploy bản Phase 2.
4. Kiểm tra thực tế bằng 2 tài khoản:
   - Tài khoản `owner` (`taidt@gmail.com`): tạo 1 mục `care_tips` (`owner_only`), cấu hình chu kỳ, và tạo 1 món quà `owner_only`; bật nút **Ẩn riêng tư** kiểm tra giao diện ẩn sạch toàn bộ mục bí mật.
   - Tài khoản `partner` (`trangngo@gmail.com`): mở `/her-profile` và `/gifts`, xác nhận chỉ thấy các mục `shared` và không thấy bất kỳ dữ liệu `owner_only` nào.
