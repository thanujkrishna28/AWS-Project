const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const region = process.env.AWS_REGION || 'us-east-1';
const bucketName = process.env.S3_BUCKET_NAME;

let s3Client = null;
let isS3Available = false;

if (bucketName) {
  try {
    // If running on EC2 with IAM role, credentials are automatically resolved.
    s3Client = new S3Client({ region });
    isS3Available = true;
    console.log(`✅ AWS S3 Client initialized for bucket: ${bucketName}`);
  } catch (err) {
    console.warn('⚠️ S3 Client initialization error:', err.message);
  }
}

// Local upload fallback directory
const localUploadsDir = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(localUploadsDir)) {
  fs.mkdirSync(localUploadsDir, { recursive: true });
}

async function uploadFile(fileBuffer, originalFilename, mimeType) {
  const fileKey = `uploads/${Date.now()}-${originalFilename.replace(/\s+/g, '_')}`;

  if (isS3Available && s3Client) {
    try {
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: fileKey,
        Body: fileBuffer,
        ContentType: mimeType
      });
      await s3Client.send(command);
      const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileKey}`;
      return { url: s3Url, key: fileKey, storage: 'S3' };
    } catch (err) {
      console.error('S3 Upload failed, falling back to local storage:', err.message);
    }
  }

  // Fallback to local storage
  const localFileName = `${Date.now()}-${originalFilename.replace(/\s+/g, '_')}`;
  const localFilePath = path.join(localUploadsDir, localFileName);
  fs.writeFileSync(localFilePath, fileBuffer);

  return {
    url: `/uploads/${localFileName}`,
    key: localFileName,
    storage: 'LocalEBS'
  };
}

module.exports = {
  s3Client,
  isS3Available: () => isS3Available,
  uploadFile
};

