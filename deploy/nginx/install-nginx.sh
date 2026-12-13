#!/usr/bin/env bash
# Cài nginx trên host, thay Apache giữ port 80, bật site mcn.examplf.de5.net.
# Chạy:  sudo bash deploy/nginx/install-nginx.sh
#
# Việc script làm:
#   1. Tải sẵn gói nginx (Apache vẫn chạy, chưa gián đoạn).
#   2. Dừng và disable Apache (giải phóng port 80).
#   3. Cài nginx, tạo lại site utility.dev.aetosky.com (đang chạy trên Apache) bằng nginx.
#   4. Bật site mcn.examplf.de5.net.
# Nếu bước 2-4 lỗi: tự dừng nginx và bật lại Apache.
#
# Quay lại Apache thủ công:
#   sudo systemctl disable --now nginx && sudo systemctl enable --now apache2
set -euo pipefail

[ "$EUID" -eq 0 ] || { echo "Cần chạy bằng sudo"; exit 1; }
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ">> Tải gói nginx"
# PPA ondrej/php đổi Label sang "deprecated" -> chấp nhận thay đổi Label để apt không dừng.
# Nếu vẫn lỗi (repo bên thứ ba), dùng danh sách gói hiện có - nginx lấy từ repo Ubuntu.
apt-get update -q --allow-releaseinfo-change-label \
  || echo "!! apt-get update có lỗi từ repo bên thứ ba - tiếp tục với danh sách gói hiện có"
apt-get install -y -q --download-only nginx

rollback() {
  echo "!! Lỗi - khôi phục Apache"
  systemctl stop nginx 2>/dev/null || true
  systemctl disable nginx 2>/dev/null || true
  systemctl enable --now apache2
}
trap rollback ERR

echo ">> Dừng Apache"
systemctl disable --now apache2

echo ">> Cài nginx"
apt-get install -y -q nginx

echo ">> Site utility.dev.aetosky.com (chuyển từ Apache)"
cat > /etc/nginx/sites-available/utility.dev.aetosky.com.conf <<'CONF'
server {
    listen 80;
    listen [::]:80;
    server_name utility.dev.aetosky.com;

    client_max_body_size 1g;

    access_log /var/log/nginx/utility.access.log;
    error_log  /var/log/nginx/utility.error.log;

    location / {
        proxy_pass http://127.0.0.1:2839;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
CONF

echo ">> Site mcn.examplf.de5.net"
install -m 644 "$SRC_DIR/mcn.examplf.de5.net.conf" /etc/nginx/sites-available/mcn.examplf.de5.net.conf

ln -sf /etc/nginx/sites-available/utility.dev.aetosky.com.conf /etc/nginx/sites-enabled/
ln -sf /etc/nginx/sites-available/mcn.examplf.de5.net.conf /etc/nginx/sites-enabled/

nginx -t
systemctl enable nginx
systemctl reload nginx

trap - ERR
echo ">> Xong. Kiểm tra:"
echo "   curl -I http://mcn.examplf.de5.net"
echo "   curl -I http://utility.dev.aetosky.com"
