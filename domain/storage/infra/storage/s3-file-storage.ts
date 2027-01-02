import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { CreateUploadUrlParams, StorageObjectMetadata } from "../../models/file-storage.schema";

export class S3FileStorage {
  private readonly s3: S3Client;
  /** Só assina URLs: o endereço entra na assinatura e precisa abrir no navegador. */
  private readonly publicS3: S3Client;
  private readonly bucket: string;

  constructor() {
    const region = process.env.S3_REGION || "us-east-1";
    const endpoint = process.env.S3_ENDPOINT || undefined;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID || "";
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || "";
    this.bucket = process.env.S3_BUCKET || "finance-tracker";

    const publicEndpoint = process.env.S3_PUBLIC_ENDPOINT || endpoint;

    const createClient = (clientEndpoint: string | undefined) =>
      new S3Client({
        region,
        endpoint: clientEndpoint,
        forcePathStyle: Boolean(clientEndpoint),
        credentials:
          accessKeyId && secretAccessKey
            ? {
                accessKeyId,
                secretAccessKey,
              }
            : undefined,
      });

    this.s3 = createClient(endpoint);
    this.publicS3 = publicEndpoint === endpoint ? this.s3 : createClient(publicEndpoint);
  }

  createUploadUrl = async ({
    key,
    mimeType,
    size,
    expiresInSec = 300,
  }: CreateUploadUrlParams): Promise<string> => {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: mimeType,
      ContentLength: size,
    });

    return await getSignedUrl(this.publicS3, command, {
      expiresIn: expiresInSec,
    });
  };

  head = async (key: string): Promise<StorageObjectMetadata | null> => {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      const response = await this.s3.send(command);

      return {
        size: response.ContentLength ?? 0,
        mimeType: response.ContentType ?? "",
      };
    } catch (error: unknown) {
      const s3Error = error as {
        name?: string;
        $metadata?: { httpStatusCode?: number };
      };
      if (
        s3Error.name === "NotFound" ||
        s3Error.name === "NoSuchKey" ||
        s3Error.$metadata?.httpStatusCode === 404
      ) {
        return null;
      }
      throw error;
    }
  };

  createDownloadUrl = async (key: string, expiresInSec = 3600): Promise<string> => {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    return await getSignedUrl(this.publicS3, command, {
      expiresIn: expiresInSec,
    });
  };

  delete = async (key: string): Promise<void> => {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    await this.s3.send(command);
  };
}
