import { CreateBucketCommand, HeadBucketCommand, PutBucketPolicyCommand } from '@aws-sdk/client-s3';
import { client } from '../lib/storage.js';

const BUCKETS = ['product-images', 'category-icons', 'avatars', 'store-logos'] as const;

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

    const publicReadPolicy = {
      Version: '2012-10-17',
      Statement: [
        {
          Sid: 'PublicReadGetObject',
          Effect: 'Allow',
          Principal: '*',
          Action: 's3:GetObject',
          Resource: `arn:aws:s3:::${bucket}/*`,
        },
      ],
    };

    await client.send(
      new PutBucketPolicyCommand({
        Bucket: bucket,
        Policy: JSON.stringify(publicReadPolicy),
      }),
    );

    console.log(`Created bucket "${bucket}" successfully`);
  }
}

createBuckets();
