/*
|--------------------------------------------------------------------------
| Routes — /api/v1
|--------------------------------------------------------------------------
| Vai trò: admin | teacher (Người ra đề) | student (Học viên)
*/
import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/health', () => ({ status: 'ok', time: new Date().toISOString() }))

const staff = middleware.role({ roles: ['admin', 'teacher'] })
const adminOnly = middleware.role({ roles: ['admin'] })
const student = middleware.role({ roles: ['student'] })
const anyone = middleware.role({ roles: ['admin', 'teacher', 'student'] })

router
  .group(() => {
    // ---------- Xác thực ----------
    router.post('auth/login', [controllers.Auth, 'login'])
    router
      .group(() => {
        router.get('auth/me', [controllers.Auth, 'me'])
        router.post('auth/logout', [controllers.Auth, 'logout'])
      })
      .use(middleware.auth())

    router
      .group(() => {
        // ---------- Người dùng ----------
        router.get('users', [controllers.Users, 'index']).use(staff)
        router
          .group(() => {
            router.post('users', [controllers.Users, 'store'])
            router.post('users/bulk', [controllers.Users, 'bulk'])
            router.patch('users/:id', [controllers.Users, 'update'])
            router.delete('users/:id', [controllers.Users, 'destroy'])
          })
          .use(adminOnly)

        // ---------- Nhóm / lớp ----------
        router.get('groups', [controllers.Groups, 'index']).use(anyone)
        router.get('groups/:id', [controllers.Groups, 'show']).use(anyone)
        router.post('groups/:id/members', [controllers.Groups, 'addMembers']).use(staff)
        router.delete('groups/:id/members/:userId', [controllers.Groups, 'removeMember']).use(staff)
        router
          .group(() => {
            router.post('groups', [controllers.Groups, 'store'])
            router.put('groups/:id', [controllers.Groups, 'update'])
            router.delete('groups/:id', [controllers.Groups, 'destroy'])
          })
          .use(adminOnly)

        // ---------- Học liệu ----------
        router
          .group(() => {
            router.get('documents', [controllers.Documents, 'index'])
            router.get('documents/:id', [controllers.Documents, 'show'])
            router.get('documents/:id/download', [controllers.Documents, 'download'])
            router.get('documents/:id/hls', [controllers.Documents, 'hls'])
            router.post('documents/:id/progress', [controllers.Documents, 'progress'])
          })
          .use(anyone)
        router
          .group(() => {
            router.post('documents', [controllers.Documents, 'store'])
            router.patch('documents/:id', [controllers.Documents, 'update'])
            router.delete('documents/:id', [controllers.Documents, 'destroy'])
            router.post('documents/:id/versions', [controllers.Documents, 'newVersion'])
            router.post('documents/:id/versions/:versionId/complete', [
              controllers.Documents,
              'completeUpload',
            ])
            router.get('documents/:id/views', [controllers.Documents, 'views'])
            router.get('documents/:id/shares', [controllers.Documents, 'shares'])
            router.post('documents/:id/shares', [controllers.Documents, 'share'])
            router.delete('documents/:id/shares/:shareId', [controllers.Documents, 'unshare'])
          })
          .use(staff)

        // ---------- Ngân hàng câu hỏi ----------
        router
          .group(() => {
            router.get('questions', [controllers.Questions, 'index'])
            router.get('questions/tags', [controllers.Questions, 'tags'])
            router.post('questions', [controllers.Questions, 'store'])
            router.post('questions/status', [controllers.Questions, 'bulkStatus'])
            router.post('questions/import', [controllers.Questions, 'import'])
            router.get('questions/imports/:id', [controllers.Questions, 'importStatus'])
            router.get('questions/:id', [controllers.Questions, 'show'])
            router.put('questions/:id', [controllers.Questions, 'update'])
            router.delete('questions/:id', [controllers.Questions, 'destroy'])
          })
          .use(staff)

        // ---------- Đề thi ----------
        router
          .group(() => {
            router.get('exams', [controllers.Exams, 'index'])
            router.post('exams', [controllers.Exams, 'store'])
            router.get('exams/:id', [controllers.Exams, 'show'])
            router.put('exams/:id', [controllers.Exams, 'update'])
            router.delete('exams/:id', [controllers.Exams, 'destroy'])
            router.put('exams/:id/questions', [controllers.Exams, 'setQuestions'])
            router.get('exams/:id/preview', [controllers.Exams, 'preview'])
            router.post('exams/:id/publish', [controllers.Exams, 'publish'])
          })
          .use(staff)

        // ---------- Kỳ thi ----------
        router.get('sessions', [controllers.ExamSessions, 'index']).use(anyone)
        router
          .group(() => {
            router.post('sessions', [controllers.ExamSessions, 'store'])
            router.get('sessions/:id', [controllers.ExamSessions, 'show'])
            router.put('sessions/:id', [controllers.ExamSessions, 'update'])
            router.delete('sessions/:id', [controllers.ExamSessions, 'destroy'])
            router.get('sessions/:id/monitor', [controllers.ExamSessions, 'monitor'])
            router.get('sessions/:id/report', [controllers.ExamSessions, 'report'])
            router.get('sessions/:id/export', [controllers.ExamSessions, 'export'])
            router.get('sessions/:id/grading', [controllers.Grading, 'pending'])
            router.get('grading/attempts/:id', [controllers.Grading, 'show'])
            router.post('grading/attempts/:id', [controllers.Grading, 'grade'])
          })
          .use(staff)

        // ---------- Làm bài (Học viên) ----------
        router
          .group(() => {
            router.post('sessions/:id/attempts', [controllers.Attempts, 'start'])
            router.get('attempts/:id', [controllers.Attempts, 'show'])
            router.put('attempts/:id/answers', [controllers.Attempts, 'save'])
            router.post('attempts/:id/events', [controllers.Attempts, 'event'])
            router.post('attempts/:id/submit', [controllers.Attempts, 'submit'])
            router.get('attempts/:id/result', [controllers.Attempts, 'result'])
          })
          .use(student)
      })
      .use(middleware.auth())
  })
  .prefix('/api/v1')
