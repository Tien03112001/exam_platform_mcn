// Tải toàn bộ file trong bucket MinIO về thư mục đích (chạy trong container api). Dùng bởi deploy/snapshot/export.sh
import { S3Client, ListObjectsV2Command, GetObjectCommand } from '@aws-sdk/client-s3'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
const out = process.argv[2]
const c = new S3Client({ region: process.env.S3_REGION, endpoint: process.env.S3_ENDPOINT, forcePathStyle: true,
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY } })
const Bucket = process.env.S3_BUCKET
let token, n = 0
do {
  const r = await c.send(new ListObjectsV2Command({ Bucket, ContinuationToken: token }))
  for (const o of r.Contents ?? []) {
    const res = await c.send(new GetObjectCommand({ Bucket, Key: o.Key }))
    const file = join(out, o.Key)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, Buffer.from(await res.Body.transformToByteArray()))
    n++
  }
  token = r.NextContinuationToken
} while (token)
console.log('exported', n, 'objects')
