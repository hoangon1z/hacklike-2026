# Báo cáo kinh doanh theo thời gian

Báo cáo nằm tại phần **Doanh thu & lãi gộp** của trang tổng quan quản trị. Tất cả dữ liệu được truy vấn từ PostgreSQL. Không có số liệu mẫu trong giao diện.

## Bộ lọc và API

- `GET /api/admin/finance/report`: KPI, so sánh, chuỗi biểu đồ, dịch vụ, khách hàng, đối soát.
- `GET /api/admin/finance/details`: chi tiết phân trang 50 dòng, sắp xếp thời gian/số tiền và ID để phá hòa.
- `GET /api/admin/finance/export`: CSV hoặc XLSX, toàn bộ bản ghi đang lọc. `view=summary|details|services|supplier|reconciliation`.
- Endpoint `/overview` cũ vẫn được giữ cho các client cũ; hỗ trợ thêm mốc ngày giờ chính xác.

Các endpoint kế thừa quyền ADMIN/SUPER_ADMIN, không cache kết quả tài chính. Bộ lọc giao diện lưu trong URL; khoảng vừa áp dụng cũng lưu tại trình duyệt để giữ khi quay lại trang. Khoảng đã lưu/gần đây là dữ liệu tại trình duyệt, không chia sẻ giữa tài khoản/thiết bị.

Tham số chung: `from`, `to`, `tz=Asia/Ho_Chi_Minh`, `basis=cohort|events`, `granularity=auto|minute|hour|day|week|month|quarter|year`, `compare=none|previous|yesterday|week|month|year|custom`, `compareFrom`, `compareTo`.

Mốc thời gian dùng ISO 8601 đến giây, có offset (`2026-11-10T08:35:12+07:00`). `to` bao gồm toàn bộ giây được nhập; SQL dùng `>= from AND < to+1 giây`. Ngày thuần của API cũ vẫn bao gồm trọn ngày cuối. Không giới hạn số ngày/năm được chọn. Chỉ hỗ trợ múi giờ Việt Nam; không quảng bá hỗ trợ DST/múi giờ khác.

Cột Prisma DateTime là timestamp không có timezone, chứa UTC. Prisma raw Date parameter là timestamptz. Các SQL báo cáo dùng chuỗi ISO UTC với cast `::timestamp` để không bị timezone phiên PostgreSQL dịch thêm 7 giờ. Kiểm thử tích hợp chủ động đặt timezone phiên thành `Asia/Ho_Chi_Minh`.

## Ý nghĩa tài chính

`cohort` là mặc định để bảo toàn cách đọc báo cáo cũ: chọn đơn theo ngày tạo, dùng trạng thái hiện tại và toàn bộ thu/hoàn của đơn. Đây **không phải** ảnh chụp doanh thu lịch sử. Giao diện ghi rõ hạn chế này.

`events` là chế độ bổ sung, có lựa chọn rõ ràng:

1. Dùng lịch sử trạng thái để xác định lần đầu đơn vào COMPLETED/PARTIAL/REFUNDED. Không suy đoán từ updatedAt.
2. Ghi nhận tiền đã thu trừ hoàn trước lúc kết thúc, vào thời điểm kết thúc đầu tiên.
3. Khoản hoàn tại/sau lần kết thúc đó ghi âm vào ngày hoàn, gồm cả khoản hoàn cùng giao dịch với trạng thái kết thúc.
4. Giá vốn snapshot ghi nhận một lần khi đơn kết thúc có providerOrderId. Chưa có bằng chứng hoàn vốn từ site mẹ; kết quả là ước tính.
5. Đơn cũ thiếu lịch sử kết thúc không tự gán ngày; số lượng được công bố trong đối soát.

Nạp ví/hoàn ví/trừ ví được lọc theo thời điểm bút toán. Giữ tiền và giải phóng tiền giữ không làm tăng/giảm số dư ví. Số dư lịch sử là tổng bút toán làm thay đổi số dư trước cuối kỳ; chỉ hiển thị khi sổ của từng ví khớp Wallet.balance hiện tại. Không khớp thì N/A, kèm số dư hiện tại riêng biệt. Nếu cuối kỳ nằm trước lúc nhập số dư khách hàng từ hệ thống cũ nhưng sau ngày mở tài khoản cũ, số dư lịch sử cũng là N/A vì không có đầy đủ giao dịch trước khi nhập.

Ứng dụng hiện chỉ có một kết nối site mẹ. Service.providerName là tên dịch vụ, không được dùng để tạo bảng xếp hạng nhà cung cấp giả. Báo cáo hiển thị nhà cung cấp chính và hiệu quả theo dịch vụ. ProviderState chỉ có số dư hiện tại; số dư site mẹ lịch sử, vốn nạp site mẹ, chi phí vận hành và lãi ròng là N/A.

Tiền được SUM và tính chênh lệch bằng PostgreSQL numeric/Prisma.Decimal, trả ra chuỗi thập phân. Giao diện định dạng VND; file giữ giá trị thập phân. Biên lãi gộp = lợi nhuận ước tính / doanh thu thuần. Giá trị đơn TB = doanh thu thuần / số đơn kết thúc; không có mẫu số thì N/A. So sánh phần trăm dùng trị tuyệt đối kỳ gốc làm mẫu; kỳ gốc 0 trả null/N/A. Dịch tháng/năm chặn từng mốc đầu/cuối bao gồm ở ngày cuối tháng đích.

## Biểu đồ, xuất và hiệu năng

Tự động: tối đa 1 giờ dùng phút; đến 48 giờ dùng giờ; đến 90 ngày dùng ngày; đến 2 năm dùng tháng; dài hơn dùng năm. Chuỗi trả các bucket có sự kiện; giao diện ghi rõ các khoảng thiếu là 0. Bucket tooltip chứa mốc đầu và cuối loại trừ, đã cắt theo chính xác khoảng báo cáo.

Chọn thủ công gây trên 5.000 bucket sẽ nhận `REPORT_RESOLUTION_TOO_FINE` và yêu cầu độ phân giải lớn hơn. Không lấy mẫu hay cắt tổng doanh thu. Không có cache để số liệu cập nhật được đối chiếu theo snapshot repeatable-read. Truy vấn thông thường timeout 60 giây.

Xuất CSV/XLSX thực hiện tại backend, keyset theo `(at,id)` theo từng lô 1.000 trong snapshot repeatable-read. Không giới hạn ở trang đang xem. Timeout xuất là 120 giây; lỗi/ngắt kết nối hủy file, không trả file cắt cụt như thành công. Chưa có hàng đợi xuất bất đồng bộ; dữ liệu vượt tài nguyên của một lần xuất cần chia khoảng rõ ràng hoặc bổ sung queue trước khi mở rộng quy mô. File ghi phạm vi, timezone, tiền tệ, bộ lọc, định nghĩa và thời điểm tạo. Chuỗi CSV có nguy cơ công thức được trung hòa. XLSX không tạo công thức từ dữ liệu người dùng.

Nút in/PDF ghi rõ chỉ in trang đang xem, thông qua hộp thoại in của trình duyệt. CSV/XLSX là đường xuất toàn bộ dữ liệu.

Migration `20261110170000_reporting_indexes` bổ sung index thời điểm/ID, tham chiếu bút toán và thời điểm chuyển trạng thái. Chưa tự áp dụng migration lên production. Khi triển khai: chạy quy trình backup/migration hiện có, `prisma migrate deploy`, rồi rebuild/restart API và web. Không tự sửa lịch sử/bút toán cũ.

## Kiểm thử

```sh
npm ci
npm run db:generate
npm run build
node --test apps/api/tests/finance.test.cjs apps/api/tests/reporting.test.cjs
```

Tích hợp yêu cầu PostgreSQL dùng riêng, **database tên reporting**, không dùng production:

```sh
DATABASE_URL="$REPORT_TEST_DATABASE_URL" npx prisma db push --schema apps/api/prisma/schema.prisma
REPORT_TEST_DATABASE_URL="$REPORT_TEST_DATABASE_URL" node --test apps/api/tests/reporting.integration.test.cjs
```

Bộ test tạo/xóa fixture trong database thử nghiệm. Bao gồm phút, 15 phút, qua nửa đêm, nhiều tháng/năm, kỳ rỗng, giây cuối có .999, kỳ so sánh, leap year, timezone phiên server, đơn tạo trước kỳ/kết thúc trong kỳ, hoàn kỳ sau, số dư lịch sử/hiện tại, khớp biểu đồ/KPI/file, phân trang và xuất đủ các trang.

Đã kiểm tra thêm bằng kết nối chỉ đọc trên dữ liệu hiện có: KPI = tổng bucket = tổng dịch vụ = tổng chi tiết xuất cho cả hai cơ sở báo cáo. Kiểm tra trình duyệt tại desktop 1440px/mobile 390px gồm dialog đến giây, drill-down, URL/reload, không tràn ngang và không có lỗi JavaScript.
