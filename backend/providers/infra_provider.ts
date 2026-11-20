import type { ApplicationService } from '@adonisjs/core/types'

/**
 * Khởi tạo hạ tầng khi ứng dụng sẵn sàng:
 * tạo bucket S3/MinIO và các index OpenSearch nếu chưa có.
 */
export default class InfraProvider {
  constructor(protected app: ApplicationService) {}

  async ready() {
    if (this.app.getEnvironment() !== 'web') return
    const logger = await this.app.container.make('logger')
    const { default: storage } = await import('#services/storage_service')
    const { default: search } = await import('#services/search_service')
    await storage
      .ensureBucket()
      .catch((error) => logger.warn({ err: error }, 'Chưa kết nối được S3/MinIO'))
    await search
      .ensureIndices()
      .catch((error) => logger.warn({ err: error }, 'Chưa kết nối được OpenSearch'))
  }

  async shutdown() {
    const { default: queue } = await import('#services/queue_service')
    await queue.close().catch(() => {})
  }
}
