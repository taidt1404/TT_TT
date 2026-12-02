# Phase 3 Setup Checklist (Supabase & Vercel)

1. Mở **Supabase Dashboard -> SQL Editor -> New query**.
2. Copy toàn bộ nội dung file `supabase/migrations/202612020001_phase3_letters_bucket_and_fixes.sql` và bấm **Run** để tạo bảng `letters`, `bucket_items`, hàm kiểm tra mở khóa `is_letter_unlocked`, RPC `get_sealed_letters_metadata()`, cùng các policy RLS liên quan.
3. Đẩy nhánh `main` lên GitHub (`git push origin main`) để Vercel tự động build và deploy bản Phase 3.
4. Kiểm tra thực tế cách ly RLS và Privacy Curtain bằng 2 tài khoản:
   - Tài khoản `owner` (`taidt@gmail.com`):
     - Vào `/letters`: tạo 1 **Hộp thư Tương lai** (`time_capsule`) chế độ `shared` có ngày mở khóa trong tương lai, và tạo thêm 1 thư **Tâm sự** chế độ `owner_only`.
     - Vào `/bucket-map`: tạo 1 mục Bucket List chế độ `owner_only`.
     - Bật nút **Ẩn riêng tư** (Privacy Curtain) và kiểm tra `/letters`, `/bucket-map`, `/archive`: toàn bộ mục `owner_only` phải ẩn sạch; số liệu thống kê, bản tải JSON và Sách kỷ niệm trên `/archive` cũng tự động loại trừ các mục `owner_only`.
   - Tài khoản `partner` (`trangngo@gmail.com`):
     - Mở `/letters`: xác nhận chỉ thấy **phong bì đang niêm phong + đếm ngược ngày mở** cho bức thư `shared` tương lai (không thấy nội dung `body` trên UI lẫn trong response mạng), và không thấy thư `owner_only`.
     - Mở `/bucket-map`: xác nhận không thấy mục Bucket List `owner_only` và chỉ chỉnh sửa/xóa được mục do mình tạo.
     - Mở `/archive`: xác nhận số lượng thống kê, bản sao lưu JSON và Sách kỷ niệm HTML không chứa dữ liệu `owner_only` và luôn giữ `body: null` cho thư viên nang thời gian đang niêm phong.
