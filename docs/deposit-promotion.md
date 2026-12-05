# Thưởng nạp đầu tháng và giờ Việt Nam

Admin → Cấu hình → Phương thức nạp → Khuyến mãi nạp đầu tháng.

- Bật/tắt độc lập. Chưa cấu hình thì **tắt**; số ngày mặc định 3 và phần trăm mặc định 5 là gợi ý, không tự kích hoạt ưu đãi.
- Số ngày đầu tháng: số nguyên 1–31. Tỷ lệ: 0–100%, tối đa 2 chữ số thập phân.
- Ví dụ bật 3 ngày, 5%: từ 00:00 ngày 1 đến trước 00:00 ngày 4 theo Asia/Ho_Chi_Minh, nạp 100.000đ được cộng 100.000đ tiền nạp và 5.000đ thưởng.
- Xét thời điểm **hệ thống xác nhận và cộng tiền thành công**, không dùng thời điểm tạo QR hay ngày khách nhập. Giao dịch nhận trước đó nhưng xác minh/cộng ví sau thời gian ưu đãi sẽ theo thời điểm cộng ví. Thay đổi cài đặt áp dụng cho lần cộng tiếp theo; không hồi tố giao dịch đã cộng.
- Áp dụng mọi đường nạp vào WalletsService.deposit: Banking/SePay, USDT QR, TxID, Binance và đối soát tiền nạp có bằng chứng. Điều chỉnh ví ADMIN_ADJUSTMENT, hoàn tiền, nhập số dư cũ không được thưởng.
- Banking trả từng phần: tính trên từng khoản tiền thực được cộng vào ví, không tính trên số tiền QR hay phần chuyển dư chưa cộng.
- Dùng Decimal, làm tròn xuống 0,01 VND mỗi lần cộng. Nạp một phần có thể có sai số làm tròn nhỏ hơn so với nạp gộp một lần; không cấp thưởng trên tiền chưa xác minh.

## Ghi sổ và chống trùng

Tiền nạp thật giữ type DEPOSIT, tiền thưởng có type DEPOSIT_BONUS riêng. Bonus có idempotencyKey `deposit-bonus:<khóa bút toán nạp>` và referenceId trỏ về cùng yêu cầu nạp. Description lưu phần trăm, số ngày, tiền gốc; createdAt lưu thời điểm cộng.

Cả hai khoản cùng nằm trong giao dịch database của đường thanh toán. Khóa Wallet theo khách hàng và kiểm tra khóa bút toán trước khi đọc ưu đãi. Webhook gửi lại, xác minh lại hoặc các luồng chạy đồng thời không tạo thêm tiền gốc/thưởng. Lỗi ghi thưởng rollback cả tiền gốc và thay đổi số dư.

DepositRequest.creditedVnd giữ tiền gốc để đối chiếu chuyển khoản. GET /payments/deposits trả thêm bonusVnd tổng hợp riêng theo yêu cầu và đúng chủ ví. UI lịch sử/thông báo hiển thị tiền thưởng riêng. Báo cáo quản trị có dòng/chi tiết “Thưởng nạp đầu tháng”, không cộng thưởng vào số tiền khách thực nạp. Sổ ví và số dư lịch sử có bao gồm thưởng. Đây là tín dụng khuyến mãi, không phải doanh thu hoặc tiền khách chuyển vào.

## Thời gian

Quy tắc khuyến mãi dùng phép chuyển UTC+7 rõ ràng, không phụ thuộc timezone máy chủ. Backend runtime đặt TZ=Asia/Ho_Chi_Minh; timestamp truy vấn/lưu vẫn chuẩn hóa UTC. Các màn hình lịch sử, thông báo, tài khoản, kiểm tra site mẹ và quản trị hiển thị Asia/Ho_Chi_Minh rõ ràng, kể cả máy khách ở múi giờ khác. Hẹn chạy đơn diễn giải thời gian nhập là giờ Việt Nam và gửi UTC có offset đúng lên API.

## Kiểm tra

```sh
npm run db:generate
npm run build
node --test apps/api/tests/deposit-promotion.test.cjs
REPORT_TEST_DATABASE_URL=postgresql://.../reporting node --test apps/api/tests/deposit-promotion.integration.test.cjs
```

Integration chỉ chạy với database dùng riêng tên reporting, có tạo/xóa fixture và setting. Không dùng production. Bao gồm Decimal, ranh giới ngày 1/ngày 4 tại UTC+7, ngày cuối tháng/năm nhuận, dữ liệu setting sai, null, chống cộng trùng đồng thời, rollback nguyên tử, tắt khuyến mãi, nạp từng phần, GET tiền thưởng theo yêu cầu và lưu/đọc cấu hình admin/public.

Migration `20261110180000_deposit_promotion` chỉ bổ sung giá trị enum DEPOSIT_BONUS. Chưa tạo bút toán thưởng hay bật ưu đãi qua migration; admin tự bật trong giao diện.
