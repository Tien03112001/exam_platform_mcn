# Exam Platform — Thi trực tuyến kết hợp chia sẻ học liệu

Đồ án: hệ thống tạo câu hỏi, tổ chức thi trực tuyến và chia sẻ tài liệu, theo luồng nghiệp vụ tham khảo OLM.vn.
Có 3 vai trò: **Admin**, **Người ra đề**, **Học viên**.

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Frontend | React 19 + TypeScript + Vite, Tailwind CSS v4, shadcn/ui (Radix), TanStack Query, hls.js |
| Backend | AdonisJS 7 (Node.js 24), Lucid ORM, VineJS, Access Token auth |
| CSDL | PostgreSQL 16 (JSONB cho phương án, đáp án, ma trận đề, bài làm) |
| Cache / phiên thi | Redis: autosave bài làm, hạn nộp, khóa bộ quét tự nộp |
| Lưu file | S3 hoặc MinIO (AWS SDK v3, presigned URL) |
| Tìm kiếm | OpenSearch (fallback: PostgreSQL ILIKE) |
| Hàng đợi | RabbitMQ (fallback: chạy job ngay trong tiến trình API) |
| Xử lý tài liệu | LibreOffice headless (Office → PDF), Mammoth / Pandoc (tách câu hỏi từ Word), FFmpeg (video → HLS), pdftotext |

## Kiến trúc

```
Trình duyệt (React SPA)
   │  /api/v1 (REST + Bearer token)          ▲ upload/tải file trực tiếp
   ▼                                          │ bằng presigned URL
Nginx ──► AdonisJS API ──────────────────────► MinIO / S3
              │   │   └─► Redis (phiên thi, autosave, deadline)
              │   └─────► PostgreSQL
              └─► RabbitMQ ──► Worker (node ace queue:work)
                                 ├─ document.process : LibreOffice / FFmpeg / pdftotext
                                 ├─ question.import  : Mammoth / Pandoc → câu hỏi nháp
                                 ├─ question.index   : OpenSearch
                                 └─ attempt.grade    : chấm tự động
```

API và Worker **dùng chung một codebase và một Docker image** (chung model, service). Worker chỉ là một tiến trình khác chạy lệnh `node ace queue:work`.

## Chạy bằng Docker (khuyến nghị)

```bash
docker compose up -d --build
```

| Dịch vụ | Địa chỉ |
|---|---|
| Web | http://localhost:18080 |
| API | http://localhost:18333/health |
| MinIO console | http://localhost:18901 (minioadmin / minioadmin) |
| RabbitMQ UI | http://localhost:18672 (guest / guest) |
| OpenSearch | http://localhost:18920 |

Dịch vụ `migrate` tự chạy migration rồi nạp dữ liệu. Với database trống, `00_snapshot_seeder` khôi phục toàn bộ **snapshot dữ liệu** (xem mục dưới); nếu không có snapshot thì `main_seeder` tạo dữ liệu demo tối thiểu.

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@example.com | Admin@123 |
| Người ra đề | teacher@example.com, teacher2@example.com … teacher4@example.com | Teacher@123 |
| Học viên | student1@example.com … student5@example.com, hv001@example.com … hv080@example.com | Student@123 |

### Snapshot dữ liệu

Toàn bộ dữ liệu demo (người dùng, nhóm, học liệu, câu hỏi, đề, kỳ thi, bài làm, log giám sát) và file trên MinIO được lưu trong `backend/database/snapshot/`:

| File | Nội dung |
|---|---|
| `data.json` | Dữ liệu 14 bảng, giữ nguyên `id` (không gồm `auth_access_tokens`) |
| `storage/` | File trong bucket MinIO: học liệu, bản PDF xem trước, file import |

- **Khôi phục:** tự động khi `docker compose up` trên database trống (volume `pgdata` mới). Seeder chèn dữ liệu, đặt lại sequence, tải file lên MinIO và đánh chỉ mục OpenSearch. Database đã có người dùng thì bỏ qua. Tắt bằng biến `SEED_SNAPSHOT=0`.
- **Chụp lại từ dữ liệu hiện tại:**

  ```bash
  bash deploy/snapshot/export.sh
  docker compose build migrate api worker
  ```

- **Làm lại từ đầu** (xóa toàn bộ dữ liệu hiện có rồi khôi phục snapshot):

  ```bash
  docker compose down -v && docker compose up -d --build
  ```

> Khi triển khai thật: đổi `APP_KEY`, mật khẩu PostgreSQL/MinIO/RabbitMQ, và không dùng snapshot dữ liệu demo (`SEED_SNAPSHOT=0`).

## Chạy khi phát triển (không Docker cho code)

Cần Node.js **24+**. Chạy hạ tầng bằng Docker:

```bash
docker compose up -d postgres redis rabbitmq minio opensearch
```

Backend:

```bash
cd backend
npm install
cp .env.example .env
node ace generate:key
node ace migration:run && node ace db:seed
npm run dev                      # API: http://localhost:3333
node ace queue:work              # Worker (cửa sổ terminal khác)
```

Máy dev cần cài `libreoffice`, `pandoc`, `ffmpeg`, `poppler-utils` để worker xử lý tài liệu.
Để dev nhanh không cần RabbitMQ/OpenSearch: để trống `RABBITMQ_URL` và `OPENSEARCH_URL` trong `.env`.

Frontend:

```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173 (proxy /api → :3333)
```

## Cấu trúc thư mục

```
backend/
  app/
    controllers/   auth, users, groups, documents, questions, exams,
                   exam_sessions, attempts, grading
    services/      access (phân quyền), storage (S3), queue (RabbitMQ), search (OpenSearch),
                   document_processor, word_import, paper (sinh đề), attempt (làm bài),
                   grading (chấm), report (thống kê + phân tích câu hỏi)
    jobs/          danh sách job nền + job import câu hỏi
    models/        Lucid models
    validators/    VineJS
    middleware/    role_middleware (phân quyền theo vai trò)
  commands/        queue_work.ts (worker)
  database/        migrations, seeders, schema_rules
  start/           routes.ts, scheduler.ts (tự nộp bài quá hạn)
  tests/unit/      test tách câu hỏi Word và chấm điểm
frontend/src/
  components/ui/   shadcn/ui
  pages/           admin, groups, documents, questions, exams, sessions, student
  lib/             api client, types
docker-compose.yml
```

## Chức năng chính

**Admin**
- Quản lý người dùng (thêm lẻ, dán từ Excel để thêm hàng loạt, khóa tài khoản)
- Tạo nhóm/lớp, phân công Người ra đề phụ trách

**Người ra đề**
- Học liệu: upload trực tiếp lên MinIO, tự chuyển Word/PPT → PDF, video → HLS; chia sẻ theo nhóm (chỉ xem / cho tải, có hạn); watermark tên người xem; theo dõi ai đã đọc, đọc bao lâu, đã tải chưa
- Ngân hàng câu hỏi: 5 loại (một đáp án, nhiều đáp án, đúng/sai, trả lời ngắn, tự luận), tag, mức độ, trạng thái Nháp → Sẵn sàng, phiên bản, **liên kết tài liệu nguồn**
- Import câu hỏi từ Word (xử lý nền) — xem mẫu bên dưới
- Đề thi: đề cố định hoặc **ma trận** (bốc ngẫu nhiên theo tag/mức độ), trộn câu và phương án, chế độ Luyện tập / Kiểm tra, chính sách công bố kết quả
- Kỳ thi: giao đề cho nhóm, thời gian mở/đóng, mã truy cập, **điều kiện phải đọc xong tài liệu**
- Theo dõi trực tiếp (tự cập nhật 5 giây), chấm tự luận, bảng điểm, xuất CSV, **phân tích độ khó và độ phân biệt** từng câu

**Học viên**
- Xem tài liệu được chia sẻ, đánh dấu đã đọc
- Làm bài: đồng hồ theo server, tự lưu (Redis), lưu tạm trên máy khi mất mạng, đánh dấu câu xem lại, ghi log rời tab / thoát toàn màn hình
- Xem kết quả, lời giải; **câu sai được gợi ý tài liệu và vị trí cần ôn lại**

## Các điểm kỹ thuật đáng trình bày khi bảo vệ

1. **Đồng hồ do server quyết định**: `deadline_at` lưu trong DB, trình duyệt chỉ hiển thị. Bộ quét (`start/scheduler.ts`) mỗi 5 giây tự nộp lượt quá hạn qua Redis sorted set, có khóa Redis để chạy nhiều instance an toàn.
2. **Autosave không đè DB**: mỗi lần chọn đáp án chỉ ghi Redis hash; khi nộp mới ghi PostgreSQL một lần.
3. **Nộp bài idempotent**: `SELECT … FOR UPDATE` trong transaction — bấm nộp nhiều lần hoặc nộp + hết giờ cùng lúc vẫn chỉ ghi nhận một bài, chỉ đẩy một job chấm.
4. **Không lộ đáp án**: đề gửi xuống trình duyệt không có `correctAnswers`/`explanation`; mỗi thí sinh một đề riêng (`paper`) đã trộn.
5. **File không đi qua API**: trình duyệt PUT thẳng lên MinIO bằng presigned URL; HLS playlist được API ký lại từng đoạn video.
6. **Xử lý nặng chạy nền** qua RabbitMQ, có dead-letter queue cho job lỗi.

## Mẫu file Word để import câu hỏi

```
Câu 1: Nội dung câu hỏi
A. Phương án A
*B. Phương án đúng (đánh dấu bằng *)
C. Phương án C
D. Phương án D
Giải thích: ...                 (tùy chọn)
Mức độ: dễ | trung bình | khó   (tùy chọn)
Tag: chuong-1, mat-ma           (tùy chọn)
Điểm: 1                         (tùy chọn)

Câu 2: Câu nhiều đáp án
A. ...
B. ...
C. ...
Đáp án: A, C

Câu 3: Câu đúng/sai
A. Đúng
B. Sai
Đáp án: A

Câu 4: Câu trả lời ngắn
Đáp án: 443 | cổng 443

Câu 5: Câu tự luận (không có phương án và không có dòng Đáp án)
```

## API (tiền tố `/api/v1`)

| Nhóm | Endpoint |
|---|---|
| Xác thực | `POST auth/login`, `GET auth/me`, `POST auth/logout` |
| Người dùng (Admin) | `GET/POST users`, `POST users/bulk`, `PATCH/DELETE users/:id` |
| Nhóm | `GET/POST groups`, `GET/PUT/DELETE groups/:id`, `POST groups/:id/members`, `DELETE groups/:id/members/:userId` |
| Học liệu | `GET/POST documents`, `GET/PATCH/DELETE documents/:id`, `POST documents/:id/versions`, `POST documents/:id/versions/:vid/complete`, `GET documents/:id/download`, `GET documents/:id/hls`, `POST documents/:id/progress`, `GET documents/:id/views`, `GET/POST documents/:id/shares`, `DELETE documents/:id/shares/:shareId` |
| Câu hỏi | `GET/POST questions`, `GET questions/tags`, `POST questions/status`, `POST questions/import`, `GET questions/imports/:id`, `GET/PUT/DELETE questions/:id` |
| Đề thi | `GET/POST exams`, `GET/PUT/DELETE exams/:id`, `PUT exams/:id/questions`, `GET exams/:id/preview`, `POST exams/:id/publish` |
| Kỳ thi | `GET/POST sessions`, `GET/PUT/DELETE sessions/:id`, `GET sessions/:id/monitor`, `GET sessions/:id/report`, `GET sessions/:id/export`, `GET sessions/:id/grading` |
| Chấm bài | `GET/POST grading/attempts/:id` |
| Làm bài (Học viên) | `POST sessions/:id/attempts`, `GET attempts/:id`, `PUT attempts/:id/answers`, `POST attempts/:id/events`, `POST attempts/:id/submit`, `GET attempts/:id/result` |

## Kiểm thử

```bash
cd backend && node ace test unit     # tách câu hỏi Word, chấm điểm
```

## Hướng phát triển

- Giám sát realtime bằng WebSocket/SSE (hiện tại frontend hỏi lại mỗi 5 giây)
- Phúc khảo, cấp chứng chỉ PDF
- Chấm phiếu trắc nghiệm giấy bằng OCR
- AI sinh câu hỏi từ nội dung tài liệu đã trích xuất
- SSO (Keycloak), giới hạn tần suất request, audit log
- Kiểm thử tải bằng k6 cho luồng làm bài
