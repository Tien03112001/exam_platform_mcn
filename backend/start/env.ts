/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
*/
import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  CORS_ORIGIN: Env.schema.string.optional(),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  // PostgreSQL
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  // Redis
  REDIS_HOST: Env.schema.string({ format: 'host' }),
  REDIS_PORT: Env.schema.number(),
  REDIS_PASSWORD: Env.schema.string.optional(),

  // S3 / MinIO
  S3_ENDPOINT: Env.schema.string.optional(),
  S3_PUBLIC_ENDPOINT: Env.schema.string.optional(),
  // true: trả URL ký sẵn dạng đường dẫn tương đối (/bucket/key) để trình duyệt gọi qua gateway cùng origin
  S3_PUBLIC_RELATIVE_URL: Env.schema.boolean.optional(),
  S3_REGION: Env.schema.string(),
  S3_BUCKET: Env.schema.string(),
  S3_ACCESS_KEY: Env.schema.string(),
  S3_SECRET_KEY: Env.schema.secret(),
  S3_FORCE_PATH_STYLE: Env.schema.boolean.optional(),

  // RabbitMQ & OpenSearch (optional)
  RABBITMQ_URL: Env.schema.string.optional(),
  OPENSEARCH_URL: Env.schema.string.optional(),

  // Document tools
  SOFFICE_BIN: Env.schema.string.optional(),
  PANDOC_BIN: Env.schema.string.optional(),
  FFMPEG_BIN: Env.schema.string.optional(),
})
