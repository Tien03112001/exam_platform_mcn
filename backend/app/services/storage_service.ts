import { createReadStream, createWriteStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import type { Readable } from 'node:stream'
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import env from '#start/env'

/**
 * Lưu trữ file trên S3 hoặc MinIO (cùng một API).
 *
 * - `client` dùng địa chỉ nội bộ (vd http://minio:9000 trong Docker).
 * - `publicClient` dùng địa chỉ mà trình duyệt truy cập được, chỉ để ký URL.
 */
class StorageService {
  readonly bucket = env.get('S3_BUCKET')

  private makeClient(endpoint?: string) {
    return new S3Client({
      region: env.get('S3_REGION'),
      endpoint,
      forcePathStyle: env.get('S3_FORCE_PATH_STYLE') ?? true,
      // Tắt checksum mặc định (aws-chunked) để tương thích MinIO và các dịch vụ S3-compatible
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      credentials: {
        accessKeyId: env.get('S3_ACCESS_KEY'),
        secretAccessKey: env.get('S3_SECRET_KEY').release(),
      },
    })
  }

  private client = this.makeClient(env.get('S3_ENDPOINT'))
  private publicClient = this.makeClient(env.get('S3_PUBLIC_ENDPOINT') ?? env.get('S3_ENDPOINT'))

  /** Tạo bucket nếu chưa có (gọi khi khởi động) */
  async ensureBucket() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }))
    } catch {
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }))
    }
  }

  private relativeUrl = env.get('S3_PUBLIC_RELATIVE_URL') ?? false

  /** Bỏ phần origin nếu bật S3_PUBLIC_RELATIVE_URL: trình duyệt gọi /bucket/key trên origin hiện tại */
  private toPublic(url: string) {
    if (!this.relativeUrl) return url
    const u = new URL(url)
    return `${u.pathname}${u.search}`
  }

  /** URL để trình duyệt upload thẳng lên S3/MinIO */
  async presignedUpload(key: string, contentType: string, expiresIn = 900) {
    const url = await getSignedUrl(
      this.publicClient,
      new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }),
      { expiresIn }
    )
    return this.toPublic(url)
  }

  /** URL tải/xem file có thời hạn */
  async presignedDownload(
    key: string,
    options: { expiresIn?: number; fileName?: string; inline?: boolean } = {}
  ) {
    const disposition = options.fileName
      ? `${options.inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(options.fileName)}`
      : undefined
    const url = await getSignedUrl(
      this.publicClient,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: disposition,
      }),
      { expiresIn: options.expiresIn ?? 600 }
    )
    return this.toPublic(url)
  }

  async put(key: string, body: Buffer | string | Readable, contentType?: string) {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType })
    )
  }

  /** File nhỏ (< 64MB) gửi dạng Buffer để có Content-Length chính xác, file lớn gửi dạng stream */
  async putFile(key: string, filePath: string, contentType?: string) {
    const { size } = await stat(filePath)
    const body = size < 64 * 1024 * 1024 ? await readFile(filePath) : createReadStream(filePath)
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ContentLength: size,
      })
    )
  }

  async getText(key: string) {
    const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }))
    return res.Body!.transformToString('utf-8')
  }

  async downloadToFile(key: string, filePath: string) {
    const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }))
    await pipeline(res.Body as Readable, createWriteStream(filePath))
  }

  async delete(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }))
  }
}

export default new StorageService()
