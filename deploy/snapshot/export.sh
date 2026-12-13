#!/usr/bin/env bash
# Chụp toàn bộ dữ liệu hiện tại vào backend/database/snapshot/ để 00_snapshot_seeder khôi phục:
#   - data.json : các bảng nghiệp vụ (không gồm auth_access_tokens / phiên đăng nhập)
#   - storage/  : toàn bộ file trong bucket MinIO
# Chạy từ thư mục gốc dự án, khi docker compose đang chạy:
#   bash deploy/snapshot/export.sh
# Sau đó build lại image backend để snapshot mới có trong image:
#   docker compose build migrate api worker
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=backend/database/snapshot

TABLES="users groups group_members documents document_versions document_shares document_views questions question_imports exams exam_questions exam_sessions attempts proctor_events"
SQL="select json_build_object('exportedAt', now(), 'tables', json_build_object("
first=1
for t in $TABLES; do
  [ $first = 1 ] || SQL="$SQL,"
  first=0
  SQL="$SQL'$t', (select coalesce(json_agg(x order by x.id), '[]'::json) from $t x)"
done
SQL="$SQL))"

mkdir -p "$OUT"
echo ">> Xuất dữ liệu database"
docker compose exec -T postgres psql -U postgres -d exam_platform -Atc "$SQL" > "$OUT/data.json.tmp"
mv "$OUT/data.json.tmp" "$OUT/data.json"

echo ">> Xuất file MinIO"
rm -rf "$OUT/storage" && mkdir -p "$OUT/storage"
docker compose run --rm --no-deps -u "$(id -u):$(id -g)" \
  -v "$PWD/deploy/snapshot/export-storage.mjs:/app/tmp_export_storage.mjs:ro" \
  -v "$PWD/$OUT/storage:/out" \
  api node tmp_export_storage.mjs /out

python3 - "$OUT/data.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
print('>> Xong, chụp lúc', d['exportedAt'])
for k, v in d['tables'].items():
    print(f'   {k}: {len(v)}')
PY
