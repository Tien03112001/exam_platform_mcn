/*
|--------------------------------------------------------------------------
| Bộ quét định kỳ (chỉ chạy trong tiến trình web)
|--------------------------------------------------------------------------
| Mỗi 5 giây tự nộp các lượt làm bài đã quá hạn. Có khóa Redis nên khi chạy
| nhiều instance API cũng chỉ một instance xử lý tại một thời điểm.
*/
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'

app.ready(async () => {
  if (app.inTest) return
  const { default: attempts } = await import('#services/attempt_service')
  const timer = setInterval(() => {
    attempts.sweepExpired().catch((error) => logger.error({ err: error }, 'Bộ quét tự nộp bài lỗi'))
  }, 5000)
  app.terminating(() => clearInterval(timer))
})
