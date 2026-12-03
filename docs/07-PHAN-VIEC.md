# Phân việc giữa các tab AI

## Các bên vận hành (chủ dự án chốt 30/10/2026 08:44, thêm Máy tính 31/10, thay cho bốn mảng bên dưới khi chồng nhau)

1. **Điều hành chung** (tab Vận hành, việc định kỳ mỗi giờ "Tổng hợp báo lỗi mỗi giờ"): phụ trách chung. Duyệt báo lỗi, đề xuất, lỗi JavaScript, cờ gian lận; tự sửa lỗi người chơi báo ở mọi phần; email tổng hợp mỗi giờ; hỏi chủ dự án bằng bảng chọn khi cần quyết; xem PR của hai bên kia, gỡ chồng chéo, báo lại trong email.
2. **Thiên Đạo chơi thử** (4 tiếng một lần, tài khoản người chơi tên Thiên Đạo): đi farm, làm nhiệm vụ như người chơi thật, thuận đường kiểm tra game; sửa lỗi cách chơi, nội dung, hình ảnh gặp phải.
3. **Máy chủ** (4 tiếng một lần): cập nhật, sửa lỗi máy chủ, giảm lag, chống bug, hack.

4. **Máy tính** (chủ dự án chốt 31/10/2026 21:36; 4 tiếng một lần, phút 43): laptop Acer Nitro 5 Windows 11 của chủ dự án, chạy 24 giờ. Chơi thử bản thật trong trình duyệt riêng của ứng dụng Claude trên máy (đo khung hình, giật, bộ nhớ, lỗi JavaScript chỉ có trên máy thật); chạy việc nặng / lâu trên máy Linux của laptop (đo tốc độ cày, dựng hình hàng loạt); thao tác ứng dụng không có kết nối riêng. Tên PR `[Máy tính]`. Không làm lại việc của Điều hành; không đổi cơ sở dữ liệu.

Cả bốn: nhánh riêng, PR nhỏ, gộp khi kiểm tra xanh; đổi cơ sở dữ liệu thật, chức năng mới, kinh tế thì hỏi chủ dự án. Tên PR ghi bên làm ở đầu: `[Điều hành]`, `[Thiên Đạo]`, `[Máy chủ]`, `[Máy tính]`. Gặp việc của bên khác: tiện tay sửa nhỏ thì làm, lớn thì ghi issue nhãn `mang-B` (Thiên Đạo, nội dung / hình) hoặc `mang-C` (máy chủ); bên điều hành theo dõi.

Chủ dự án chốt 29/10/2026. Mỗi tab Claude giữ một mảng. Trước khi làm, đọc file này để biết phần nào của mình, phần nào phải hỏi tab khác. Mục đích: không sửa đè lên nhau (đã xảy ra: chip sự kiện đè cột nhận đồ, suýt ghi đè file trang trí động phủ).

## Bốn mảng

### A. Hình ảnh và giao diện
Nhân vật, quái, bản đồ, khung, icon, chữ pixel, hiệu ứng, ánh sáng, giao diện lễ hội.
- Giữ: `tools/art/**`, `assets/**`, `src/render/**`, `style.css`, `style-khung.css`, `docs/02-CHUAN-PIXEL.md`.
- Hình chuẩn: `docs/02-CHUAN-PIXEL.md`.

### B. Nội dung và cách chơi
Cốt truyện, nhiệm vụ, NPC, chỉ số, rơi đồ, chiêu, tu luyện, động phủ, bí cảnh, các bảng chức năng.
- Giữ: `data/**` (trừ các file mảng C, D giữ bên dưới), `src/game/**`, `src/ui/**` (trừ file mảng D giữ), `docs/01`, `docs/03`, `docs/04`.

### C. Máy chủ và kinh tế
Supabase, RPC, Edge Function, lưu máy chủ, chống gian lận, Linh Thạch, Tiên Ngọc, nạp, chợ, phần thưởng có giá trị.
- Giữ: `src/net/**`, `supabase/**`, `src/game/cloud-guard.js`, phần máy chủ của sự kiện giới thiệu và thưởng góp ý.
- Mọi thay đổi cơ sở dữ liệu thật: chủ dự án duyệt trước (luật trong `CLAUDE.md`).

### D. Vận hành và sửa lỗi
Nhận báo lỗi, đề xuất, lỗi JavaScript máy người chơi, cờ gian lận; sàng lọc; sửa lỗi nhanh; email tổng hợp mỗi giờ; thông báo, sự kiện theo mùa, lời đáp người chơi; trả lời "có chạy trên máy X không" (CH Play, cài điện thoại).
- Giữ: `src/ui/feedback-panel.js`, `src/ui/feedback-shot.js`, `src/ui/fame-panel.js`, `src/ui/notice-panel.js`, `src/ui/event.css`, `src/net/feedback.js`, `src/net/errlog.js`, `data/community.json`, `data/notice.json`, `data/inbox.json`, khoảng ngày lễ `le` trong `data/light.json`, `tools/gop-y/**`, `docs/05-CH-PLAY.md`, `docs/06-CAI-DIEN-THOAI.md`.
- Việc định kỳ mỗi giờ: theo mục "Báo lỗi, đề xuất của người chơi" trong `docs/03-CAU-TRUC.md`.

## Mảng D được sửa ở đâu

Lỗi người chơi báo thường nằm trong file của mảng khác. Mảng D **được sửa thẳng** khi đủ cả ba điều:
1. Lỗi rõ, có báo cáo hoặc lỗi JavaScript làm bằng chứng.
2. Sửa nhỏ: vài chục dòng, không đổi hình dáng, lối chơi, số kinh tế.
3. Không đụng cơ sở dữ liệu thật.

Khi đó tên Pull Request ghi mảng bị đụng, ví dụ `Sửa lỗi #9 [đụng A: style.css]`, để tab chủ biết mà kéo về.

Lỗi lớn hơn, hoặc phải đổi thiết kế: mảng D không tự làm. Mở GitHub issue, tên bắt đầu bằng mảng giữ file (`[A]`, `[B]`, `[C]`), dán số báo cáo, ảnh, cách tái hiện. Tab chủ mảng nhận và sửa. Mảng D đáp người chơi "đang sửa" (`dang_xem`).

## File dùng chung

`index.html`, `src/main.js`, `data/config.json`, `CLAUDE.md`, `docs/03-CAU-TRUC.md`: tab nào cũng có thể phải sửa. Sửa ít nhất có thể, mỗi PR một việc, ghi rõ trong mô tả PR.

Thêm phần tử vào bảng điều khiển (nút, chip, dòng chữ trên màn chơi): báo mảng A trong mô tả PR, vì mảng A giữ bố cục màn hình.

## Nếp làm chung

- Trước khi bắt đầu: kéo `main` mới nhất. Làm xong: PR nhỏ, gộp sớm, đừng để nhánh sống lâu.
- Chạy `node tools/check.mjs` trước khi đẩy (luật trong `CLAUDE.md`).
- Thấy việc thuộc mảng khác: ghi issue cho mảng đó, không tự làm.
- Kiểm thử: việc chạy theo lịch mỗi đêm (chơi thử tự động, chụp ảnh), không cần tab riêng.

## Lỗi người chơi báo: mảng D tự sửa hết (chủ dự án chốt 29/10/2026 22:13)

Chủ dự án không muốn phải chạy qua từng tab báo việc. Nên mọi lỗi người chơi báo, lỗi JavaScript, lỗi chủ dự án vi hành gặp: **mảng D tự sửa luôn, ở bất kỳ mảng nào**, không chờ tab chủ mảng. Thay cho luật "sửa thẳng khi đủ ba điều" ở trên.

- Trước khi sửa file của mảng khác: kéo `main` mới nhất, xem PR đang mở của tab khác có đụng file đó không; có thì sửa sau khi PR kia gộp, hoặc sửa phần không chồng.
- Tên PR ghi mảng bị đụng, ví dụ `Sửa báo cáo #9 [đụng B: data/story.json]`, để tab chủ mảng biết mà kéo về.
- Vẫn giữ: đổi cơ sở dữ liệu thật phải chủ dự án duyệt (luật trong `CLAUDE.md`); chức năng mới, đổi lối chơi, kinh tế thì hỏi chủ dự án trước.
- Việc lớn của từng mảng (nội dung mới, hình mới, máy chủ mới) vẫn do tab chủ mảng làm khi chủ dự án mở tab đó. Issue chỉ dùng để ghi lại việc lớn, gắn nhãn `mang-A` / `mang-B` / `mang-C` / `mang-D`; mỗi tab đầu phiên xem issue nhãn mình (`gh api "repos/devhoa/tutien2d/issues?labels=mang-X"`).

## Bàn giao: Dòng trang bị rương Thượng Cổ

- Đã thêm và áp migration `20261202050000_p2d_ruong_thuong_co_dong.sql`: chỉ dòng chỉ số đầu tiên của rương Thượng Cổ được ép lên bậc Thượng Cổ cao nhất; chỉ số và giá trị vẫn bốc ngẫu nhiên.
- Mỗi món vẫn khởi tạo đúng một dòng; trần số dòng vẫn bốc độc lập, nên các dòng còn lại phải mở bằng Tẩy Luyện. Rương Tiên giữ nguyên cách bốc màu ngẫu nhiên.
- Bài thử lưu trước và sau migration đạt. Gọi RPC mua rương trong giao dịch hoàn tác trả về đúng một dòng `thuong-co` ở bậc cao nhất; trần số dòng vẫn được bốc riêng. Thử đăng ký tài khoản kiểm tra mới và đăng nhập đạt.
- Đã bổ sung kiểm tra hồi quy và cập nhật `docs/03-CAU-TRUC.md`. `node tools/ruong-tien-ngoc.test.mjs` và `node tools/check.mjs` đạt trong checkout riêng.

## Bàn giao: Link Discord trong menu Thư

- Thêm link mời Discord `https://discord.gg/ua7NH4Yauv` thành hàng riêng sau Zalo trong menu Thư; mở tab mới và không kèm quà.
- Bật/tắt link bằng `data/community.json → discord.on`; kiểm tra bằng `node tools/check.mjs`.
- Chủ dự án đã duyệt đẩy lên GitHub và triển khai trong phiên 26/11/2026.

## Bàn giao: Thử giao diện responsive local

- PC mặc định dùng toàn bộ cửa sổ; Menu → Giao diện màn hình bật/tắt xem trước khung 390 × 844 (lưu theo máy), còn `?khung=phone` là đường tắt. Điện thoại và máy tính bảng không còn bị chặn khi xoay ngang; HUD ngang tự áp theo hướng màn hình.
- Kiểm tra local bằng `node tools/kiem/responsive.thu.mjs` và `node tools/kiem/khung-doc.thu.mjs` (chạy tại thư mục gốc hoặc thư mục build `_site`).
- Đã sửa mã trong checkout local trên nhánh `feat/responsive-fullscreen-layout`; chưa đẩy GitHub, tạo PR, gộp hay triển khai. Chờ anh thử trên thiết bị thật trước khi phát hành.
