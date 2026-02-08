import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import fs from "fs/promises";
import path from "path";
import { env } from "@/lib/env";

const s3 =
  env.STORAGE_DRIVER === "s3"
    ? new S3Client({
        endpoint: env.S3_ENDPOINT,
        region: env.S3_REGION,
        forcePathStyle: env.S3_FORCE_PATH_STYLE,
        credentials:
          env.S3_ACCESS_KEY && env.S3_SECRET_KEY
            ? {
                accessKeyId: env.S3_ACCESS_KEY,
                secretAccessKey: env.S3_SECRET_KEY,
              }
            : undefined,
      })
    : null;

export async function uploadBuffer({
  key,
  buffer,
  contentType,
}: {
  key: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{ key: string; url: string }> {
  if (env.STORAGE_DRIVER === "s3" && s3) {
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      }),
    );

    const url = env.S3_ENDPOINT
      ? `${env.S3_ENDPOINT.replace(/\/$/, "")}/${env.S3_BUCKET}/${key}`
      : `https://${env.S3_BUCKET}.s3.${env.S3_REGION}.amazonaws.com/${key}`;

    return { key, url };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(path.dirname(path.join(uploadsDir, key)), { recursive: true });
  await fs.writeFile(path.join(uploadsDir, key), buffer);
  return {
    key,
    url: `/uploads/${key}`,
  };
}

