# Quản lý sự kiện

Bảng `public.p2d_event` lưu công tắc và cấu hình chung của các sự kiện. Máy chơi chỉ có quyền đọc; chủ dự án bật/tắt trong Supabase Dashboard → **Table Editor** → `p2d_event`.

## Các cột

- `event_id`: mã ổn định, ví dụ `noel`, `tet`, `trung-thu`.
- `name`: tên hiển thị.
- `enabled`: công tắc chính. Tắt thì sự kiện không hoạt động.
- `starts_at`, `ends_at`: thời gian tùy chọn có múi giờ. Để trống cả hai nếu chỉ muốn bật/tắt thủ công. `ends_at` là thời điểm sự kiện ngừng hoạt động.
- `config`: cấu hình riêng dạng JSON; code của sự kiện sẽ đọc các thuộc tính mà nó hỗ trợ.

Migration thêm sẵn hàng `noel` ở trạng thái tắt. Trong Table Editor, đổi `enabled` thành `true` để bật, `false` để tắt. Sau khi đổi, máy chơi nhận trạng thái mới trong tối đa khoảng một phút.

Có thể thêm hàng sự kiện tương lai bằng **Insert row**. Ví dụ: `event_id=tet`, `name=Tết Nguyên Đán`, `enabled=false`, `config={}`. Dùng mã không dấu, chữ thường; mã này cần khớp với mã sự kiện trong game.

SQL tương đương để chạy trong SQL Editor:

```sql
update public.p2d_event set enabled = true where event_id = 'noel';
update public.p2d_event set enabled = false where event_id = 'noel';
```

> Tiến độ, Chuông Tuyết, quà và bảng xếp hạng Noel cũ trên trình duyệt đã được xóa. Hiện bảng chỉ điều khiển trạng thái và có thể gọi boss hình ảnh thử; cần làm RPC/Edge Function và lưu dữ liệu phía máy chủ trước khi mở phần nhiệm vụ, đổi quà hoặc xếp hạng.
