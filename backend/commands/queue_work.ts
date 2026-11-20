import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

/**
 * Worker xử lý job nền từ RabbitMQ:
 *   node ace queue:work --concurrency=2
 *
 * Chạy trong container có sẵn LibreOffice, Pandoc, FFmpeg.
 */
export default class QueueWork extends BaseCommand {
  static commandName = 'queue:work'
  static description = 'Chạy worker xử lý job nền (RabbitMQ)'
  static options: CommandOptions = { startApp: true, staysAlive: true }

  @flags.number({ description: 'Số job xử lý song song', default: 2 })
  declare concurrency: number

  async run() {
    const { default: queue } = await import('#services/queue_service')
    const { default: storage } = await import('#services/storage_service')
    const { default: search } = await import('#services/search_service')
    if (!queue.enabled) {
      this.logger.error('Chưa cấu hình RABBITMQ_URL')
      this.exitCode = 1
      return this.terminate()
    }
    await storage.ensureBucket()
    await search.ensureIndices()
    await queue.consume(this.concurrency)
    this.logger.success(`Worker đang lắng nghe hàng đợi (concurrency=${this.concurrency})`)
  }
}
