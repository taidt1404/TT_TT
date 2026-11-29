# Đặc tả Thiết kế: Hành trình Cặp đôi (Couple Journey Web App)

- **Ngày tạo**: 2026-11-29
- **Trạng thái**: Chờ người dùng duyệt (Spec Review)
- **Workspace**: `d:\WorkSpace\Projects\TT_TT`
- **Ngôn ngữ giao diện**: Tiếng Việt
- **Stack công nghệ**: Next.js (App Router, TypeScript, Tailwind CSS) + Supabase (Auth, PostgreSQL, Row Level Security, Storage) + Vercel

---

## 1. Mục tiêu & Phạm vi sản phẩm

Xây dựng một Web App riêng tư cho cặp đôi (hai người yêu nhau, hướng tới hôn nhân) giúp:
1. Lưu vết hành trình tình yêu qua từng **Chương** (*Mới quen → Chính thức yêu → Đính hôn → Kết hôn*).
2. Ghi lại **Kỷ niệm & Kho ảnh/video** theo dòng thời gian và bản đồ địa điểm.
3. Xây dựng **Hồ sơ Chi tiết về Cô ấy** với **2 lớp phân quyền**:
   - Lớp chia sẻ (`shared`): Sở thích, thói quen, size đồ/giày/nhẫn, điều nhạy cảm — để cô ấy cảm nhận sự tinh tế và có thể tự cập nhật.
   - Lớp bí mật (`owner_only`): Bí kíp dỗ dành, quan sát riêng, tâm sự cá nhân, kế hoạch cầu hôn, ý tưởng quà bất ngờ — chỉ mình `owner` xem được.
4. Theo dõi **Quà tặng & Wishlist**, **Hộp thư Tương lai** (mở khóa theo ngày hoặc theo Chương), và **Bucket List + Bản đồ kỷ niệm**.
5. Đảm bảo quyền sở hữu dữ liệu lâu dài thông qua tính năng **Xuất dữ liệu (Export Archive)** và thiết kế sạch theo 3 giai đoạn (Phases).

---

## 2. Kiến trúc tổng thể & Bảo mật (Auth & RLS)

### 2.1. Kiến trúc ứng dụng
- **Frontend & Server Actions / Route Handlers**: Next.js App Router (TypeScript strict), chạy trên Vercel.
- **Backend & Database**: Một project Supabase duy nhất cung cấp:
  - **Supabase Auth**: Tắt đăng ký công khai (*Public Sign-up disabled*). Chỉ có 2 tài khoản được khởi tạo sẵn trong 1 không gian cặp đôi (`couple_space`):
    - `owner`: Tài khoản của bạn (toàn quyền với dữ liệu `shared` và `owner_only`).
    - `partner`: Tài khoản của người yêu (đọc/ghi dữ liệu `shared`; bị chặn hoàn toàn ở tầng database với dữ liệu `owner_only`).
  - **PostgreSQL + Row Level Security (RLS)**: Mọi bảng chứa dữ liệu riêng tư đều có cột `visibility` (`'shared' | 'owner_only'`). Chính sách RLS kiểm tra vai trò từ bảng `couple_members` (`auth.uid() = user_id`), đảm bảo tài khoản `partner` không thể đọc, chèn, sửa hoặc xóa các bản ghi `owner_only` ngay cả khi gọi trực tiếp API Supabase.
  - **Supabase Storage (Private Bucket)**: Toàn bộ ảnh kỷ niệm lưu trong bucket riêng tư `memories-media`, chỉ cấp Signed URL ngắn hạn cho phiên đã đăng nhập hợp lệ và có quyền xem bài kỷ niệm tương ứng.

### 2.2. Ranh giới Module (Domain Boundaries)
Codebase tổ chức theo các module độc lập trong `src/modules/` để mỗi phase phát triển gọn gàng, dễ kiểm thử:
- `auth`: Đăng nhập, phiên người dùng, kiểm tra vai trò (`owner` / `partner`), trạng thái *Privacy Curtain* (ẩn nhanh mục bí mật trên UI).
- `journey`: Không gian cặp đôi (`couple_settings`), `chapters`, `milestones`, bộ đếm ngày, engine nhắc việc (`reminders`).
- `memories`: Nhật ký kỷ niệm (`memories`), ảnh/video (`memory_media`), `MediaStorage` adapter, bộ lọc/tìm kiếm.
- `her-profile`: Hồ sơ cô ấy 2 lớp (`her_profile_items`) và theo dõi chu kỳ chăm sóc (`her_care_cycles`).
- `gifts`: Quà tặng & Wishlist (`gift_ideas`).
- `letters`: Tâm sự riêng & Hộp thư tương lai (`letters`).
- `bucket-map`: Bucket List (`bucket_items`) và bản đồ địa điểm kỷ niệm (Leaflet + OpenStreetMap).
- `archive`: Đóng gói và xuất toàn bộ dữ liệu (JSON + manifest ảnh + bản in HTML/PDF).

---

## 3. Thiết kế Dữ liệu (PostgreSQL Schema)

Tất cả các bảng đều có `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at timestamptz DEFAULT now()`, `updated_at timestamptz DEFAULT now()`.

### 3.1. Không gian, Thành viên & Hành trình (Phase 1)
1. **`couple_members`**
   - `user_id uuid PRIMARY KEY REFERENCES auth.users(id)`
   - `role text NOT NULL CHECK (role IN ('owner', 'partner'))`
   - `display_name text NOT NULL`
   - `avatar_path text`
2. **`couple_settings`** (1 bản ghi duy nhất cho cặp đôi)
   - `id uuid PRIMARY KEY`
   - `space_title text NOT NULL` (vd: *"Hành trình của chúng mình"*)
   - `met_date date` (ngày đầu gặp / quen)
   - `dating_start_date date` (ngày chính thức yêu)
   - `engaged_date date`
   - `married_date date`
   - `partner_birthday date`
   - `active_chapter_id uuid` *(liên kết `REFERENCES chapters(id) ON DELETE SET NULL` sau khi tạo bảng `chapters`)*
3. **`chapters`**
   - `stage text NOT NULL CHECK (stage IN ('getting_to_know', 'dating', 'engaged', 'married', 'custom'))`
   - `title text NOT NULL`
   - `subtitle text`
   - `start_date date NOT NULL`
   - `end_date date`
   - `cover_media_path text`
   - `sort_order integer NOT NULL DEFAULT 0`
4. **`milestones`**
   - `chapter_id uuid REFERENCES chapters(id) ON DELETE SET NULL`
   - `title text NOT NULL`
   - `event_date date NOT NULL`
   - `description text`
   - `is_annual_recurring boolean NOT NULL DEFAULT false`
   - `visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only'))`
   - `created_by uuid NOT NULL REFERENCES auth.users(id)`

### 3.2. Kỷ niệm & Media (Phase 1)
5. **`memories`**
   - `chapter_id uuid REFERENCES chapters(id) ON DELETE SET NULL`
   - `title text NOT NULL`
   - `content text NOT NULL`
   - `happened_at timestamptz NOT NULL`
   - `location_name text`
   - `latitude double precision`
   - `longitude double precision`
   - `mood text` (vd: `happy`, `romantic`, `cozy`, `emotional`, `funny`)
   - `tags text[] NOT NULL DEFAULT '{}'`
   - `visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only'))`
   - `created_by uuid NOT NULL REFERENCES auth.users(id)`
6. **`memory_media`**
   - `memory_id uuid NOT NULL REFERENCES memories(id) ON DELETE CASCADE`
   - `media_type text NOT NULL CHECK (media_type IN ('image', 'video_link'))`
   - `storage_path text` (dùng cho `image` lưu trong Supabase Storage)
   - `external_url text` (dùng cho `video_link` như YouTube Unlisted / Google Drive)
   - `caption text`
   - `sort_order integer NOT NULL DEFAULT 0`

> **Quy tắc RLS cho `memory_media`**: Chỉ cho phép đọc/ghi nếu người dùng hiện tại được phép truy cập bản ghi `memories` cha tương ứng.

### 3.3. Hồ sơ Cô ấy & Quà tặng (Phase 2)
7. **`her_profile_items`**
   - `category text NOT NULL CHECK (category IN ('food_drink', 'sizes_style', 'habits', 'dislikes_allergies', 'care_tips', 'secret_notes'))`
   - `label text NOT NULL` (vd: *"Trà sữa"*, *"Size giày"*, *"Khi giận"*)
   - `value text NOT NULL` (vd: *"Ô long nhài 50% đường, ít đá, trân châu trắng"*)
   - `notes text`
   - `visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only'))`
   - `updated_by uuid NOT NULL REFERENCES auth.users(id)`
   - *Ràng buộc mặc định*: Các mục thuộc `care_tips` và `secret_notes` mặc định tạo với `visibility = 'owner_only'`.
8. **`her_care_cycles`**
   - `last_period_start date NOT NULL`
   - `average_cycle_days integer NOT NULL DEFAULT 28 CHECK (average_cycle_days BETWEEN 18 AND 45)`
   - `average_period_days integer NOT NULL DEFAULT 5 CHECK (average_period_days BETWEEN 2 AND 10)`
   - `comfort_notes text` (vd: *"Thích uống nước gừng ấm, hay đau lưng ngày 1–2"*)
   - `visibility text NOT NULL DEFAULT 'owner_only' CHECK (visibility IN ('shared', 'owner_only'))`
9. **`gift_ideas`**
   - `title text NOT NULL`
   - `description text`
   - `reference_url text`
   - `estimated_price integer`
   - `occasion text` (vd: *"Sinh nhật"*, *"8/3"*, *"Kỷ niệm yêu"*, *"Bất ngờ"*)
   - `planned_date date`
   - `status text NOT NULL DEFAULT 'wishlist' CHECK (status IN ('wishlist', 'planned', 'gifted'))`
   - `gifted_at date`
   - `her_reaction text`
   - `visibility text NOT NULL DEFAULT 'owner_only' CHECK (visibility IN ('shared', 'owner_only'))`
   - `created_by uuid NOT NULL REFERENCES auth.users(id)`

### 3.4. Hộp thư Tương lai & Bucket List (Phase 3)
10. **`letters`**
    - `title text NOT NULL`
    - `body text NOT NULL`
    - `letter_type text NOT NULL CHECK (letter_type IN ('reflection', 'time_capsule'))`
    - `unlock_at timestamptz` (bắt buộc nếu là `time_capsule` mở theo ngày)
    - `unlock_chapter_id uuid REFERENCES chapters(id) ON DELETE SET NULL` (tùy chọn mở khi đạt tới Chương mới, vd: *Kết hôn*)
    - `visibility text NOT NULL DEFAULT 'owner_only' CHECK (visibility IN ('shared', 'owner_only'))`
    - `created_by uuid NOT NULL REFERENCES auth.users(id)`
    - *Ràng buộc RLS*: Không trả `body` cho `partner` nếu `visibility = 'owner_only'`, hoặc nếu `letter_type = 'time_capsule'` mà điều kiện mở chưa thỏa mãn (`(unlock_at IS NULL OR unlock_at > now())` và `unlock_chapter_id` chưa phải chương hiện tại hoặc chương đã qua). Có view/RPC `letters_metadata_for_partner` chỉ trả tiêu đề, người gửi, `unlock_at` và `unlock_chapter_id` để hiển thị phong bì niêm phong cùng đồng hồ đếm ngược.
11. **`bucket_items`**
    - `title text NOT NULL`
    - `category text NOT NULL CHECK (category IN ('travel', 'food', 'experience', 'before_wedding', 'other'))`
    - `description text`
    - `target_date date`
    - `status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed'))`
    - `completed_at date`
    - `completed_memory_id uuid REFERENCES memories(id) ON DELETE SET NULL`
    - `visibility text NOT NULL DEFAULT 'shared' CHECK (visibility IN ('shared', 'owner_only'))`

---

## 4. Chiến lược Lưu trữ Media (Media Adapter)

- Tạo interface `MediaStorageAdapter` trong `src/modules/memories/storage/` với các phương thức `uploadImage`, `getSignedUrl`, `deleteMedia`.
- **Triển khai Phase 1**: `SupabaseStorageAdapter` dùng bucket riêng tư `memories-media`.
- **Nén ảnh Client-side trước khi upload**: Sử dụng Canvas/Browser Image Compression chuyển ảnh gốc sang WebP (chiều rộng tối đa `1600px`, chất lượng `0.82`), giảm dung lượng từ 4–8MB xuống còn ~150–300KB/ảnh.
- **Video**: Lưu dưới dạng `video_link` (YouTube Unlisted / Google Drive / link riêng) để không làm đầy giới hạn 1GB của Supabase Free Tier; khi cần nâng cấp dung lượng ảnh lớn hơn về sau, chỉ cần thêm `R2StorageAdapter` mà không thay đổi nghiệp vụ UI hay DB.

---

## 5. Thiết kế Giao diện (UI/UX) & Cơ chế Nhắc việc

### 5.1. Hệ thống thẩm mỹ (*Warm Romantic Editorial & Modern Scrapbook*)
- **Màu sắc**:
  - Nền chính: `#FAF6F0` (kem giấy ấm)
  - Nền thẻ: `#FFFFFF` với viền `#EAE0D5`
  - Chữ chính: `#2D2622`, chữ phụ: `#786B63`
  - Màu nhấn chính: `#C86D5B` (terracotta ấm), màu nhấn phụ cho cột mốc lớn: `#C49A45` (vàng đồng), màu nhãn bí mật: `#5C5470` (`🔒 Riêng tư`)
- **Typography**: `Lora` hoặc `Playfair Display` cho tiêu đề; `Be Vietnam Pro` cho nội dung và nhập liệu tiếng Việt.
- **Thẻ Polaroid**: Viền trắng dày hơn ở cạnh dưới chứa `caption` và ngày chụp, hỗ trợ xem ảnh toàn màn hình (Lightbox).
- **Privacy Curtain (Nút Ẩn nhanh mục bí mật)**: Hiển thị ở thanh trên cùng cho tài khoản `owner`. Khi bật, toàn bộ mục `owner_only` (thẻ, nhắc việc chu kỳ, kế hoạch quà bí mật, thư riêng) được ẩn khỏi giao diện ngay lập tức để bạn tự tin mở app cạnh người yêu.

### 5.2. Điều hướng & Màn hình chính
- **Desktop**: Thanh sidebar bên trái (240px) + vùng nội dung trung tâm tối đa 1080px.
- **Mobile**: Thanh bottom navigation 5 mục (*Trang chủ*, *Hành trình*, *+ Ghi nhanh*, *Về Cô ấy*, *Thêm*).
- **Modal "+ Ghi nhanh"**: Mở từ mọi trang để tạo nhanh một **Kỷ niệm** hoặc một **Ghi chú sở thích/thói quen của cô ấy** dưới 10 giây khi đang đi hẹn hò.

### 5.3. Engine Nhắc việc Trực tiếp trong App (`reminders`)
Tính toán thuần (pure functions) từ dữ liệu hiện có, hiển thị tối đa trong **cửa sổ 14 ngày tới** trên Dashboard:
1. **Cột mốc & Ngày kỷ niệm** (`milestones` có `is_annual_recurring = true`, sinh nhật từ `couple_settings.partner_birthday`, mốc 100/365/500/1000 ngày yêu).
2. **Chăm sóc chu kỳ** (`her_care_cycles` — chỉ hiện với `owner` khi không bật *Privacy Curtain*): Dự báo trước 3 ngày đến kỳ tiếp theo kèm ghi chú chăm sóc (`comfort_notes`).
3. **Kế hoạch quà tặng** (`gift_ideas` có `status = 'planned'` và `planned_date` trong 14 ngày tới).
4. **Thư hẹn giờ** (`letters` sắp đến ngày mở hoặc đã mở khóa hôm nay).

---

## 6. Xử lý lỗi & An toàn dữ liệu

- **Giữ bản nháp khi mất mạng / lỗi upload**: Form viết kỷ niệm tự động lưu tạm nội dung chữ vào `localStorage` theo key `draft_memory`. Nếu upload 1 ảnh bị lỗi, các ảnh đã thành công vẫn giữ nguyên và cho phép bấm *Thử lại* riêng ảnh lỗi.
- **Chống sửa giờ thiết bị với Hộp thư Tương lai**: So sánh `unlock_at <= now()` bằng hàm thời gian máy chủ PostgreSQL trong RLS/RPC, không dựa vào `new Date()` phía trình duyệt.
- **Onboarding khi dữ liệu trống**: Nếu `couple_settings` chưa cấu hình ngày quen/ngày yêu, Dashboard hiển thị thẻ hướng dẫn 2 bước gọn nhẹ để thiết lập Chương đầu tiên.

---

## 7. Kế hoạch Kiểm thử (Testing Strategy)

1. **Unit Tests (Vitest)**:
   - Bộ đếm ngày quen/ngày yêu (xử lý múi giờ `Asia/Ho_Chi_Minh`, năm nhuận, các mốc tròn 100/365 ngày).
   - Engine nhắc việc 14 ngày (`reminders`): kỷ niệm hằng năm, dự báo chu kỳ, kế hoạch quà, thư đến hạn mở.
   - Logic lọc dữ liệu của *Privacy Curtain* và schema validation bằng `zod`.
2. **Bảo mật RLS Integration Tests**:
   - Xác minh tài khoản `partner` **không đọc được** bản ghi `visibility = 'owner_only'` ở các bảng `milestones`, `memories`, `memory_media`, `her_profile_items`, `her_care_cycles`, `gift_ideas`, `letters`.
   - Xác minh tài khoản `partner` **không đọc được** `letters.body` của `time_capsule` khi `unlock_at > now()`.
3. **Kiểm tra Build & UI**:
   - `tsc --noEmit`, `npm run lint`, `npm run build` đều phải pass sạch.
   - Kiểm thử thủ công/responsive các luồng chính ở cả viewport mobile (375px) và desktop (1280px).

---

## 8. Lộ trình Triển khai 3 Giai đoạn

### Phase 1: Nền tảng, Hành trình & Kỷ niệm *(Ưu tiên xây đầu tiên)*
- Khởi tạo project Next.js (TypeScript + Tailwind), cấu hình font/theme *Warm Romantic Editorial*.
- Viết SQL migrations + RLS policies cho `couple_members`, `couple_settings`, `chapters`, `milestones`, `memories`, `memory_media` + Private Storage Bucket.
- Đăng nhập 2 tài khoản, Onboarding thiết lập ban đầu, *Privacy Curtain*.
- Dashboard đếm ngày & nhắc cột mốc, trang Timeline theo Chương, tạo/sửa kỷ niệm kèm nén & upload ảnh WebP, thẻ Polaroid & Lightbox.

### Phase 2: Hồ sơ Cô ấy 2 lớp & Quà tặng
- Migration & RLS cho `her_profile_items`, `her_care_cycles`, `gift_ideas`.
- Trang *Về Cô ấy* (phân nhóm, tìm kiếm tức thì, tab bí kíp riêng tư, theo dõi chu kỳ chăm sóc).
- Trang *Quà tặng & Wishlist* (tách lớp gợi ý chung và kế hoạch bí mật).
- Tích hợp nhắc chu kỳ & dịp tặng quà vào Engine Nhắc việc trên Dashboard.

### Phase 3: Hộp thư Tương lai, Bucket List, Bản đồ & Export
- Migration & RLS/RPC cho `letters` (bao gồm khóa thời gian phía PostgreSQL) và `bucket_items`.
- Trang *Tâm sự & Hộp thư Tương lai* (hiệu ứng phong bì niêm phong & đếm ngược).
- Trang *Bucket List* (liên kết ngược tới Kỷ niệm khi hoàn thành) & *Bản đồ Kỷ niệm* (Leaflet + OpenStreetMap).
- Tính năng **Export Archive**: Tải gói sao lưu JSON + danh sách ảnh + bản xem/in HTML thành sách kỷ niệm PDF.
