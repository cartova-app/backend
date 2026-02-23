import { CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import { client } from '../src/lib/storage.js';

const BUCKETS = ['product-images', 'category-icons', 'avatars'] as const;

async function bucketExists(bucket: string): Promise<boolean> {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return true;
  } catch {
    return false;
  }
}

async function createBuckets() {
  for (const bucket of BUCKETS) {
    if (await bucketExists(bucket)) {
      console.log(`Bucket "${bucket}" already exists`);
      continue;
    }

    await client.send(new CreateBucketCommand({ Bucket: bucket }));
    console.log(`Created bucket "${bucket}"`);
  }
}

createBuckets();
