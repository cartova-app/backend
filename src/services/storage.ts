import { PutObjectCommand } from '@aws-sdk/client-s3';
import env from '../env.js';
import { client } from '../lib/storage.js';

export const BUCKETS = ['product-images', 'category-icons', 'avatars', 'store-logos'] as const;

type Bucket = (typeof BUCKETS)[number];

export const saveFile = async (bucket: Bucket, file: File) => {
  const buffer = Buffer.from(await file.arrayBuffer());

  const key = `${Date.now()}-${file.name}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: buffer,
    ContentType: file.type,
  });

  await client.send(command);

  return key;
};

export const constructUrl = (bucket: Bucket, key: string) => {
  const encodedKey = encodeURIComponent(key);
  return `${env.RUSTFS_ENDPOINT_URL}/${bucket}/${encodedKey}`;
};
