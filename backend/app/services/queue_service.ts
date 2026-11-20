import amqp, { type Channel, type ChannelModel } from 'amqplib'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import { jobs, type JobName, type JobPayloads } from '#jobs/index'

const EXCHANGE = 'exam-platform'
const QUEUE = 'exam-platform.jobs'
const DEAD_LETTER = 'exam-platform.jobs.dead'

/**
 * Hàng đợi công việc nền trên RabbitMQ.
 *
 * Khi không cấu hình RABBITMQ_URL (môi trường dev), job được chạy ngay
 * trong tiến trình API để không cần dựng RabbitMQ.
 */
class QueueService {
  private connection?: ChannelModel
  private channel?: Channel

  get enabled() {
    return Boolean(env.get('RABBITMQ_URL'))
  }

  private async getChannel() {
    if (this.channel) return this.channel
    this.connection = await amqp.connect(env.get('RABBITMQ_URL')!)
    this.channel = await this.connection.createChannel()
    await this.channel.assertExchange(EXCHANGE, 'direct', { durable: true })
    await this.channel.assertQueue(DEAD_LETTER, { durable: true })
    await this.channel.assertQueue(QUEUE, {
      durable: true,
      deadLetterExchange: '',
      deadLetterRoutingKey: DEAD_LETTER,
    })
    await this.channel.bindQueue(QUEUE, EXCHANGE, 'job')
    this.connection.on('close', () => {
      this.channel = undefined
      this.connection = undefined
    })
    return this.channel
  }

  /** Đẩy một job vào hàng đợi */
  async dispatch<N extends JobName>(name: N, payload: JobPayloads[N]) {
    if (!this.enabled) {
      // Chạy nền ngay trong tiến trình hiện tại
      setImmediate(() => {
        this.run(name, payload).catch((error) =>
          logger.error({ err: error, job: name }, 'Job thất bại')
        )
      })
      return
    }
    const channel = await this.getChannel()
    channel.publish(EXCHANGE, 'job', Buffer.from(JSON.stringify({ name, payload })), {
      persistent: true,
      contentType: 'application/json',
    })
  }

  async run<N extends JobName>(name: N, payload: JobPayloads[N]) {
    const handler = jobs[name] as (p: JobPayloads[N]) => Promise<void>
    await handler(payload)
  }

  /** Worker: nhận và xử lý job (gọi từ lệnh `node ace queue:work`) */
  async consume(prefetch = 2) {
    const channel = await this.getChannel()
    await channel.prefetch(prefetch)
    await channel.consume(QUEUE, async (message) => {
      if (!message) return
      const { name, payload } = JSON.parse(message.content.toString())
      const started = Date.now()
      try {
        await this.run(name, payload)
        channel.ack(message)
        logger.info({ job: name, ms: Date.now() - started }, 'Job hoàn thành')
      } catch (error) {
        logger.error({ err: error, job: name }, 'Job thất bại, chuyển sang dead-letter queue')
        channel.nack(message, false, false)
      }
    })
  }

  async close() {
    await this.connection?.close()
  }
}

export default new QueueService()
