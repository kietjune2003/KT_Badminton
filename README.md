# Trang web bán vợt cầu lông cũ

Trang web tĩnh (HTML, CSS, JS thuần), tự lấy danh sách vợt còn hàng từ Google Sheet và hiển thị cho khách xem. Chạy miễn phí trên GitHub Pages.

Gồm 3 file cần đưa lên GitHub: `index.html`, `style.css`, `script.js`.

## Cách hoạt động

- Trong file Google Sheet có sheet **Web**, tự lọc các vợt còn hàng (trạng thái "Còn hàng" ở sheet Thu mua), mới nhập xếp lên đầu.
- Chỉ sheet **Web** được công bố. Các sheet Thu mua, Bán hàng, Tồn kho, Tổng quan vẫn riêng tư, khách không thấy giá vốn hay lãi.
- Vợt bán xong (đã nhập ở sheet Bán hàng) sẽ tự biến mất khỏi trang web sau vài phút.

## Bước 1: Công bố sheet Web (một lần duy nhất)

1. Mở file Google Sheet, nhấn **Tệp > Chia sẻ > Xuất bản lên web** (tiếng Anh: File > Share > Publish to web).
2. Ở ô thứ nhất, đổi **Toàn bộ tài liệu** thành sheet **Web**.
3. Ở ô thứ hai, chọn định dạng **Giá trị được phân tách bằng dấu phẩy (.csv)**.
4. Nhấn **Xuất bản**, xác nhận, rồi sao chép đường link hiện ra.

Link có dạng `https://docs.google.com/spreadsheets/d/e/.../pub?gid=...&single=true&output=csv`. Nếu muốn ngừng công bố, quay lại đây bấm **Ngừng xuất bản**.

## Bước 2: Dán link vào code

Mở `script.js`, sửa phần `CONFIG` ở đầu file:

```js
SHOP_NAME: "Tên shop của bạn",
SHEET_CSV_URL: "dán link CSV ở bước 1",
MESSENGER_URL: "https://m.me/ten-trang-facebook-cua-ban",
ZALO_URL: "https://zalo.me/0912345678",
```

- Nút nào để nguyên chữ mẫu (`TEN_TRANG...`, `SO_DIEN...`) sẽ tự ẩn.
- Tên trang Facebook lấy ở cuối link trang của bạn (facebook.com/**ten-trang**).

## Bước 3: Thêm ảnh cho từng vợt

1. Tải ảnh vợt lên Google Drive.
2. Chuột phải vào ảnh, chọn **Chia sẻ**, đổi quyền truy cập thành **Bất kỳ ai có đường liên kết** (Người xem), nhấn **Sao chép đường liên kết**.
3. Dán link vào cột **Link ảnh (Google Drive)** ở sheet **Thu mua**, đúng dòng của cây vợt đó.

Trang web tự đổi link chia sẻ thành link ảnh. Nếu ảnh không hiện, gần như chắc chắn là chưa mở quyền "Bất kỳ ai có đường liên kết". Vợt chưa có ảnh vẫn hiện bình thường với khung "Chưa có ảnh".

Nên dùng ảnh dọc, tỉ lệ khoảng 4:5, để hiển thị đẹp nhất.

## Bước 4: Đưa lên GitHub Pages

1. Đăng nhập github.com, tạo repository mới, ví dụ `vot-cau-long`, để chế độ **Public**.
2. Nhấn **Add file > Upload files**, kéo 3 file `index.html`, `style.css`, `script.js` vào, rồi **Commit changes**.
3. Vào **Settings > Pages**. Ở mục **Build and deployment**, chọn **Deploy from a branch**, nhánh **main**, thư mục **/ (root)**, nhấn **Save**.
4. Đợi 1 đến 2 phút, trang sẽ có địa chỉ `https://TEN-GITHUB.github.io/vot-cau-long/`.

## Bước 5: Gắn link lên Facebook

Dán địa chỉ trang vào phần giới thiệu, nút liên kết hoặc bài ghim của trang Facebook. Mỗi vợt có link riêng dạng `.../#ma=MA_VOT`, khách mở là thấy ngay chi tiết cây đó, nên bạn có thể gắn link này vào từng bài đăng bán.

Muốn link khi chia sẻ có ảnh xem trước đẹp: tải một ảnh (ví dụ `og-image.jpg`) lên repo, bỏ comment dòng `og:image` trong `index.html` và thay bằng link đầy đủ của ảnh. Nếu Facebook hiện xem trước cũ, dán link vào công cụ Sharing Debugger của Facebook để làm mới.

## Cập nhật hằng ngày

Bạn chỉ làm việc trong Google Sheet như bình thường. Khi nhập vợt mới ở sheet Thu mua (có giá niêm yết và link ảnh) hoặc nhập đơn bán, trang web tự cập nhật sau khoảng 5 phút do Google lưu bộ nhớ đệm. Không cần chạm vào GitHub nữa.

## Lưu ý quan trọng

- Không thêm cột giá vốn, lãi hay thông tin người mua, người bán vào sheet **Web**, vì mọi thứ trong sheet này đều công khai.
- Mã vợt (ví dụ `YN_88ST_1210`) và giá niêm yết sẽ hiển thị công khai.
- Cột **Giá niêm yết** ở sheet Thu mua là giá hiện lên web. Nếu để trống, trang hiện "Liên hệ".

## Xử lý lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Trang báo "Chưa kết nối với Google Sheet" | Chưa dán link CSV vào `SHEET_CSV_URL` trong `script.js`. |
| Báo "Chưa tải được danh sách vợt" | Kiểm tra đã nhấn **Xuất bản**, link là link **.csv** của sheet **Web** (không phải link sửa sheet). |
| Báo không tìm thấy dòng tiêu đề | Link đang trỏ nhầm sheet. Công bố lại đúng sheet **Web**. |
| Ảnh không hiện | Mở quyền **Bất kỳ ai có đường liên kết** cho ảnh trong Drive. |
| Vợt mới nhập chưa lên | Chờ khoảng 5 phút. Kiểm tra vợt đang "Còn hàng" và chưa nằm trong sheet Bán hàng. |
| Sửa code nhưng trang không đổi | Đợi 1 đến 2 phút để GitHub Pages cập nhật, rồi tải lại trang bằng Ctrl + F5. |
