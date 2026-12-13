import { S3Client } from "@aws-sdk/client-s3";

// Upload R2 opsional: tanpa env-nya server tetap jalan, upload gambar membalas 503.
const configured = Boolean(
  process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY
);

if (!configured) {
  console.warn("Kredensial R2 belum diisi: upload gambar dimatikan.");
}

const r2 = configured
  ? new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    })
  : null;

export default r2;
