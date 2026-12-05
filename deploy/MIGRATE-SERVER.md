# Chuyển Hacklike43 sang server khác

## Các gói bàn giao

- `hacklike-source-*.tar.gz`: mã nguồn hiện tại, cả các thay đổi chưa commit, Dockerfile, Compose, migration và hướng dẫn. Không chứa node_modules, .git, dữ liệu output hay secret production.
- `hacklike-private-state-*.tar.gz`: cấu hình production, khóa/certificate TLS, cấu hình rclone, snapshot PostgreSQL, Redis, ảnh bài đăng và biên nhận provider. Đây là gói nhạy cảm: quyền 600, chỉ truyền bằng SSH/SCP và không đưa lên Git hoặc đường dẫn web công khai.
- `SHA256SUMS`: kiểm tra các gói sau khi truyền bằng `sha256sum -c SHA256SUMS`.

Snapshot đóng gói khi website đang chạy chỉ phục vụ chuẩn bị/kiểm thử khôi phục. Khi chuyển thật phải lấy bản cuối cùng sau khi dừng ghi, vì website còn phát sinh đơn và nạp tiền.

## Chuẩn bị server mới

1. Cài Docker Engine + Compose plugin, rclone, Python 3, gzip, util-linux, cron và logrotate. Đồng bộ giờ server; timezone ứng dụng là Asia/Ho_Chi_Minh.
2. Giải nén source vào `/home/ubuntu/hacklike`. Giải nén gói private vào thư mục riêng có quyền 700.
3. Copy `private/config/env.production` vào `/home/ubuntu/hacklike/.env.production`, quyền 600. Copy `private/config/tls/` vào `/etc/hacklike43/tls/`, thư mục 700, file 600. Nếu đổi domain, chỉnh WEB_URL, PUBLIC_SITE_URL, Nginx và chứng chỉ.
4. Copy `private/config/rclone.conf` vào `/home/ubuntu/.config/rclone/rclone.conf`, quyền 600. Nếu Google đã thu hồi token, cần đăng nhập lại; copy config không khôi phục quyền đã bị Google thu hồi.
5. Dùng cả hai file Compose HTTPS cho mọi thao tác production:

```bash
cd /home/ubuntu/hacklike
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml build api web provider-transport
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml up -d postgres redis
```

Chưa bật API/web/worker trên server mới trước khi hoàn tất khôi phục và cutover; không chạy hai server xử lý chung tài khoản provider, webhook và ví nhận.

## Cutover thật

1. Chọn thời gian chuyển. Trên server cũ, dừng web và API (worker nằm trong API), tạm dừng cron backup. Không xóa volume. Ngừng ghi dữ liệu trước khi lấy bản cuối.
2. Lấy PostgreSQL dump cuối và Redis snapshot, ảnh bài đăng, provider receipts cuối; truyền sang server mới qua SCP. Giữ server cũ dừng để tránh gửi đơn/cộng tiền song song.
3. Server mới chỉ chạy postgres/redis, khôi phục dump vào database trống. Lệnh dưới dùng đường dẫn tuyệt đối tới dump cuối vừa chuyển:

```bash
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --exit-on-error --no-owner --no-privileges' < /ABSOLUTE/PATH/postgres-final.dump
```

Không import vào database đang có dữ liệu. Không tự chạy `--clean` hoặc `down -v` để xóa dữ liệu cũ.

4. Khôi phục `uploads.tar.gz` vào volume `hacklike_announcement_uploads` và `provider-receipts.tar.gz` vào `hacklike_provider_receipts` bằng `tar -xzf` trong container tạm gắn đúng volume. Giữ ownership trong archive. Nếu đổi tên project Compose thì tên volume đổi tương ứng.
5. Nếu khôi phục Redis, dừng Redis và dùng volume `hacklike_redis_data` trống. Copy `redis-snapshot.rdb` vào volume dưới tên `dump.rdb`, giữ owner redis (UID/GID của image). Không để AOF cũ trong volume vì Redis ưu tiên AOF và có thể bỏ qua RDB. Bản snapshot được lấy bằng `redis-cli --rdb`; bản cuối lấy sau khi dừng API/web và trước khi bật server mới. Khởi động Redis lại, kiểm tra số key và log nạp RDB trước khi bật API. Nếu thay vào đó khôi phục toàn bộ volume Redis, lấy volume sau khi Redis đã dừng sạch để AOF nhất quán.
6. Bật stack trên server mới, dùng `up -d --no-build`. API tự chạy `prisma migrate deploy`. Kiểm tra `/api/health`, đăng nhập admin, số dư, đơn đang chờ, ví nhận và hàng đợi. Kiểm tra `nginx -t`.
7. Chuyển DNS/origin Cloudflare sang server mới, Full (strict); cập nhật webhook SePay nếu domain thay đổi. Mở cổng 443 trên firewall. Bật cron backup ở server mới sau khi kiểm tra một bản upload thành công. Tắt cron server cũ để hai server không cùng prune thư mục backup.

## Backup Google Drive mỗi 5 phút

Script: `deploy/backup-database-to-drive.sh`. Mặc định Drive remote `hacklike_gdrive:Hacklike43-backups/postgres`, giữ 5 bản trên Drive và 5 bản hợp lệ tại `/var/backups/hacklike/postgres`. Nếu upload lỗi, vẫn giữ bản local. Script dùng flock chống chạy chồng, kiểm tra pg_restore và MD5 remote; chỉ xóa bản cũ sau upload thành công. Backup database không bao gồm Redis, ảnh và receipts, cần đóng gói thêm khi chuyển server.

```bash
sudo install -m 700 deploy/backup-database-to-drive.sh /usr/local/sbin/hacklike-backup-database
sudo install -m 644 deploy/hacklike-backup.cron /etc/cron.d/hacklike-backup
sudo install -m 644 deploy/hacklike-backup.logrotate /etc/logrotate.d/hacklike-backup
sudo systemctl enable --now cron
sudo /usr/local/sbin/hacklike-backup-database
sudo tail -20 /var/log/hacklike-backup.log
```

Có thể đặt APP_DIR, RCLONE_CONFIG, REMOTE, STAGING_DIR, KEEP trong `/etc/hacklike-backup.conf` (root, quyền 600). Chạy mỗi 5 phút, 24/24 khi VPS hoạt động.

Đăng nhập lại rclone trên server nếu gặp `invalid_grant`:

```bash
sudo rclone config reconnect hacklike_gdrive: --config /home/ubuntu/.config/rclone/rclone.conf
```

Nếu server không có trình duyệt, mở SSH tunnel từ Mac tới cổng 53682 rồi mở link auth mà rclone hiển thị. Không gửi OAuth token vào chat. Sau đăng nhập, chạy backup thủ công và chỉ coi Drive đã hoạt động khi log có `OK uploaded and verified`.
