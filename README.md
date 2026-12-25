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

**Nhiều ảnh cho một cây vợt:** dán nhiều link Drive vào cùng một ô **Link ảnh**, mỗi link một dòng (bấm Alt + Enter để xuống dòng trong ô) hoặc cách nhau bằng dấu cách. Ảnh đầu tiên là ảnh bìa hiện ngoài danh sách, các ảnh còn lại hiện thành dãy ảnh nhỏ trong khung chi tiết.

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


## Các tính năng giúp khách quyết định nhanh

- **Thanh liên hệ cố định** ở cuối màn hình điện thoại, luôn có nút Nhắn Messenger và Nhắn Zalo.
- **Tin nhắn mẫu tự sao chép**: trong khung chi tiết, khi khách bấm Nhắn Messenger hoặc Nhắn Zalo, trang tự sao chép câu hỏi có sẵn tên vợt, mã và giá để khách chỉ việc dán vào khung chat. Sửa câu mẫu ở `MESSAGE` trong `script.js`.
- **Nhãn "Mới về"** cho vợt nhập trong vòng 7 ngày (đổi số ngày ở `NEW_DAYS`). Nhãn dựa vào cột Ngày nhập, tức ngày mua ở sheet Thu mua.
- **Lọc theo mức giá** (dưới 1 triệu, 1 đến 2 triệu, trên 2 triệu). Chỉnh các mức ở `PRICE_RANGES`.
- **Dòng cam kết** ở đầu trang (`COMMITMENTS`). Chỉ ghi những điều shop thật sự làm. Ví dụ nếu có bảo hành hoặc cho đổi trả thì thêm một dòng, còn không thì để nguyên hoặc để `[]` để ẩn.
- **Sao chép link từng cây vợt** để khách gửi cho bạn bè, và bạn dán vào bài đăng bán.

## Tải ảnh hàng loạt (chỉ chủ shop thấy)

Tính năng này cho phép bạn chọn một cây vợt rồi tải cả loạt ảnh lên cùng lúc. Ảnh được thu nhỏ ngay trên trình duyệt, lưu vào thư mục **Anh vot cau long** trên Google Drive, và link tự điền vào ô **Link ảnh** của đúng cây vợt trong sheet Thu mua. Khách chỉ thấy ảnh, không thấy nút tải lên.

### Cài đặt một lần (khoảng 10 phút)

1. Mở `script.google.com` bằng **tài khoản Google đang chứa file sheet** (nên là tài khoản riêng của shop), chọn **Dự án mới** (New project).
2. Xóa đoạn code mẫu, mở file `apps-script/Code.gs` trong thư mục này, copy toàn bộ rồi dán vào. Dòng `SHEET_ID` ở đầu đã điền sẵn ID file sheet của bạn.
3. Bấm biểu tượng **bánh răng (Cài đặt dự án)**, kéo xuống **Script properties**, chọn **Add script property**:
   - Property: `ADMIN_KEY`
   - Value: một mật khẩu dài, khó đoán, tối thiểu 16 ký tự, ví dụ ghép vài từ ngẫu nhiên. Đây là mã bạn sẽ nhập trên trang web.
4. Quay lại trình soạn thảo, chọn hàm `authorize` ở thanh công cụ rồi bấm **Chạy** (Run). Google hỏi cấp quyền Drive và Sheets. Nếu hiện cảnh báo "Google hasn't verified this app", chọn **Advanced** rồi **Go to ... (unsafe)**. Đây là script của chính bạn nên an toàn.
5. Bấm **Triển khai (Deploy) > Triển khai mới (New deployment)**, bấm biểu tượng bánh răng cạnh "Select type" và chọn **Web app**. Đặt:
   - **Execute as:** Me (tài khoản của bạn)
   - **Who has access:** Anyone
   Bấm **Deploy** và **copy Web app URL** (kết thúc bằng `/exec`).
6. Mở `script.js` trên GitHub, dán URL đó vào `UPLOAD_URL`. Nên đổi luôn `ADMIN_PARAM` từ `"quantri"` thành một từ khó đoán hơn. Commit, Cloudflare tự triển khai lại.

### Cách dùng hằng ngày

1. Mở trang web với đuôi `?` cộng `ADMIN_PARAM`, ví dụ `https://ten-du-an.pages.dev/?quantri`.
2. Nhập mã quản trị (`ADMIN_KEY`). Thanh vàng "Chế độ quản trị" hiện ở đầu trang. Từ lần sau, trình duyệt này tự nhận bạn, không cần nhập lại và không cần thêm đuôi.
3. Bấm vào một cây vợt, kéo xuống khung **Tải ảnh lên cho cây vợt này**, bấm **Chọn nhiều ảnh** (hoặc kéo thả), rồi bấm **Tải lên**.
4. Ảnh mới hiện ngay cho bạn, còn khách sẽ thấy sau vài phút do Google lưu bộ nhớ đệm.
5. Dùng xong bấm **Thoát** trên thanh vàng, nhất là khi dùng máy không phải của bạn.

### Lưu ý

- Ảnh mới được **thêm vào sau** các ảnh đã có, ảnh đầu tiên vẫn là ảnh bìa. Muốn đổi ảnh bìa hoặc xóa ảnh, sửa trực tiếp trong ô Link ảnh ở sheet Thu mua (mỗi link một dòng).
- Mỗi lần gửi tối đa 5 ảnh, tool tự chia thành nhiều lượt. Ảnh được thu nhỏ còn tối đa 1600px.
- Nút tải lên ẩn với khách, nhưng **mã nguồn trang vẫn công khai** nên người rành kỹ thuật có thể thấy tính năng này tồn tại. Họ không dùng được nếu không có mã quản trị. Vì vậy đừng chia sẻ mã, đừng dùng mã giống mật khẩu khác.
- Link Apps Script nằm trong `script.js` công khai, và đó là bình thường. Bảo mật nằm ở mã quản trị, kiểm tra ở phía Apps Script.
- Muốn đổi mã quản trị: sửa `ADMIN_KEY` trong Script properties. Mọi trình duyệt đã đăng nhập sẽ bị đăng xuất ở lần dùng kế tiếp.
- Sau mỗi lần sửa `Code.gs` phải bấm **Triển khai > Quản lý các bản triển khai > Sửa > Phiên bản mới**, nếu không thay đổi không có hiệu lực.
- Ảnh nằm trong Drive của tài khoản chạy Apps Script. Nếu ai mở trực tiếp link Drive của ảnh có thể thấy tên chủ tài khoản đó, nên dùng tài khoản Google riêng của shop.

## Thư viện ảnh trong chi tiết vợt

- Nhiều ảnh được xếp thành một dải vuốt ngang được. Trên điện thoại khách vuốt tay, trên máy tính bấm mũi tên hoặc phím mũi tên trái phải. Có số thứ tự (ví dụ 3 / 8) và dãy ảnh nhỏ bên dưới để nhảy tới ảnh bất kỳ.
- Ảnh luôn hiện **trọn khung, không bị cắt**, nên thấy đủ cả cây vợt. Cây chỉ có 1 ảnh thì không hiện mũi tên và dãy ảnh nhỏ.
- Bố cục tự đổi theo màn hình: điện thoại hiện toàn màn hình với nút Messenger và Zalo dính đáy, từ 720px trở lên chia hai cột (ảnh bên trái, thông tin bên phải tự cuộn).
- Ảnh trong danh sách chỉ tải bản nhỏ, ảnh trong chi tiết tải bản lớn khi cần, nên trang vẫn nhẹ dù một cây có nhiều ảnh.

## Logo, biểu tượng và ảnh chia sẻ

Thư mục có sẵn bộ hình cho tên web (hình tròn xanh, vợt trắng, quả cầu vàng):

| File | Dùng để làm gì |
|---|---|
| `logo.svg` | Logo hiện cạnh tên shop ở đầu trang |
| `favicon.svg` | Biểu tượng nhỏ trên tab trình duyệt |
| `apple-touch-icon.png` | Biểu tượng khi khách lưu trang ra màn hình chính điện thoại |
| `og-image.png` | Ảnh xem trước khi dán link lên Facebook (1200 x 630) |

**Nhớ tải cả 4 file ảnh này lên repo cùng với `index.html`, `style.css`, `script.js`.**

- **Đổi logo của riêng bạn:** đặt file logo (PNG, SVG hoặc JPG, nên là hình vuông) vào cùng thư mục với `index.html`, rồi sửa `LOGO_URL` trong `script.js` thành tên file đó, ví dụ `"logo-cua-toi.png"`. Muốn bỏ logo thì để `LOGO_URL: ""`. Logo lỗi hoặc thiếu file thì tự ẩn, trang vẫn chạy bình thường.
- **Đổi biểu tượng tab:** thay file `favicon.svg`, hoặc sửa dòng `<link rel="icon" ...>` trong `index.html`.
- **Bật ảnh xem trước trên Facebook:** trong `index.html`, tìm đoạn comment có dòng `og:image`, bỏ dấu comment và thay `TEN-DU-AN.pages.dev` bằng địa chỉ trang thật của bạn. Facebook yêu cầu link đầy đủ có `https://`, nên mình chưa thể điền sẵn. Sau khi đẩy lên, dán link trang vào công cụ Sharing Debugger của Facebook để làm mới ảnh xem trước.
- `og-image.png` có in sẵn tên "Vợt cầu lông cũ". Nếu bạn đổi tên shop, ảnh này cần làm lại cho khớp.

## Kính lúp trên ảnh chính

- **Máy tính:** rê chuột lên ảnh chính trong khung chi tiết vợt, một kính lúp tròn phóng to đúng chỗ con trỏ. Lăn con lăn chuột để tăng hoặc giảm độ phóng đại (từ 1,8 đến 5 lần). Rê ra ngoài vùng ảnh thì kính tự tắt.
- **Điện thoại:** chạm giữ vào ảnh khoảng 0,3 giây rồi kéo ngón tay, kính nằm phía trên ngón tay để không bị che. Nhấc tay thì kính tắt. Vuốt nhanh vẫn chuyển ảnh bình thường.
- Lần đầu mở có dòng gợi ý nhỏ ở góc ảnh ("Rê chuột lên ảnh để phóng to" hoặc "Chạm giữ vào ảnh để phóng to"), dùng thử một lần là dòng này tự ẩn.
- Kính lúp tự tải ngầm bản ảnh nét hơn khi khách bắt đầu rê, nên chi tiết rõ hơn ảnh đang hiển thị.
- Chỉnh độ phóng đại ban đầu bằng `ZOOM_LEVEL` trong `script.js` (mặc định 2.6).

## Bộ lọc

- Tìm kiếm, ba nút lọc (**Hãng**, **Trọng lượng**, **Mức giá**) và ô sắp xếp nằm chung **một hàng** trên máy tính. Trên điện thoại và máy tính bảng là hai hàng gọn (tìm kiếm và sắp xếp ở trên, ba nút lọc chia đều ở dưới), không còn dài như trước.
- Bấm một nút để mở danh sách. **Hãng** và **Trọng lượng** chọn được nhiều lựa chọn cùng lúc (ví dụ Yonex và Victor), nút hiện "Yonex +1". **Mức giá** chọn một mức, chọn xong tự đóng.
- Mỗi lựa chọn có số vợt kèm theo, tính theo các bộ lọc khác đang bật. Lựa chọn nào không còn vợt thì mờ đi. Nút đang lọc đổi sang màu xanh.
- Có nút **Xóa bộ lọc** khi đang lọc. Trên điện thoại, danh sách trượt lên từ đáy màn hình với nút **Xong**.
- Dùng được bằng bàn phím: mũi tên lên xuống để chọn, Enter hoặc Space để bật tắt, Esc để đóng.

## Mã vợt công khai (không lộ ngày nhập)

Mã trong sheet **Thu mua** (ví dụ `YN_88ST_1210`, có đuôi ngày) giữ nguyên để bạn quản lý. Mã hiện trên web là mã khác, dạng `VT-7JK58ZBP`, được **tự tính** từ mã gốc ở cột **Mã vợt** của sheet **Web** nên không lộ ngày và không cần sửa code trang web.

- Cùng một cây vợt luôn ra cùng một mã, nên link từng vợt (`.../#ma=VT-...`) không đổi theo thời gian. Mã không đảo ngược ra mã gốc được nếu không biết công thức.
- Khách nhắn "mã VT-..." thì bạn tra bằng tên vợt kèm trong tin nhắn mẫu. Nếu muốn tra bằng mã, báo mình thêm một cột "Mã web" vào sheet Thu mua (chỉ bạn thấy).
- Link vợt cũ đã gửi dạng `#ma=YN_88ST_1210` sẽ không còn mở đúng cây đó, chỉ hiện danh sách.
- **Tính năng tải ảnh hàng loạt đã cập nhật theo:** phải **cập nhật lại `apps-script/Code.gs`** (dán đè code mới vào Apps Script rồi **Triển khai > Quản lý các bản triển khai > Sửa > Phiên bản mới**). Code mới hiểu cả mã công khai lẫn mã gốc, và đặt tên file ảnh trên Drive theo mã công khai.
- Ảnh đã tải trước đây có tên chứa mã gốc có ngày. Muốn đổi sang tên mới, trong Apps Script chọn hàm `renameOldPhotos` rồi bấm **Chạy** một lần.
- **Công thức ở sheet Web (ô A4) và hàm `publicCode` trong `Code.gs` phải giống hệt nhau** (cùng các hằng số). Đừng sửa một nơi mà không sửa nơi kia, nếu không tải ảnh sẽ báo không tìm thấy mã.

**Lưu ý:** cột **Ngày nhập** của sheet Web vẫn nằm trong file CSV công khai, vì trang web dùng nó để hiện nhãn "Mới về" và sắp xếp. Người rành kỹ thuật vẫn đọc được ngày nhập từ CSV, dù không thấy trên giao diện. Nếu muốn giấu hẳn, cần đổi trang web dùng một cột "Mới về" (đúng hoặc sai) thay cho ngày.

## Chọn ảnh chính (chỉ chủ shop thấy)

Ảnh chính là ảnh hiện ở danh sách vợt (ảnh bìa của thẻ). Khách bấm vào vợt mới thấy các ảnh còn lại.

1. Mở trang bằng chế độ quản trị (xem mục "Tải ảnh hàng loạt"), bấm vào một cây vợt có từ 2 ảnh trở lên.
2. Vuốt hoặc bấm ảnh nhỏ để xem đúng ảnh bạn muốn làm bìa. Góc trên bên trái ảnh có nút vàng **Đặt làm ảnh chính**.
3. Bấm nút. Ảnh đó chuyển lên đầu, nhãn đổi thành **Ảnh chính**, và ảnh nhỏ đầu tiên có dấu sao. Danh sách của bạn đổi ngay, khách thấy sau vài phút.

Ảnh đang là ảnh chính thì chỉ hiện nhãn "Ảnh chính", không có nút. Vợt chỉ có 1 ảnh thì không hiện gì. Khách thường không thấy nút, nhãn hay dấu sao nào.

Cách hoạt động: Apps Script đưa link ảnh bạn chọn lên **đầu** ô **Link ảnh** ở sheet Thu mua, các ảnh còn lại giữ nguyên thứ tự. Bạn cũng tự đổi ảnh chính được bằng cách sửa thứ tự các dòng trong ô đó, dòng đầu là ảnh chính.

**Cần cập nhật lại `apps-script/Code.gs`** (dán đè rồi **Triển khai > Quản lý các bản triển khai > Sửa > Phiên bản mới**), vì tính năng này thêm một hành động mới ở phía Apps Script. Chưa cập nhật thì bấm nút sẽ báo lỗi "Yêu cầu không hợp lệ".
