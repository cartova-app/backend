import { S3Client } from '@aws-sdk/client-s3';

export const client = new S3Client({
  region: 'cn-east-1',
  credentials: {
    accessKeyId: process.env.RUSTFS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.RUSTFS_SECRET_ACCESS_KEY!,
  },
  endpoint: process.env.RUSTFS_ENDPOINT_URL!,
  forcePathStyle: true,
});
