import { cloudinary, cloudinaryReady } from "../config/cloudinary";
import { ApiError } from "../utils/apiError";

// The client-declared MIME type can be faked, so also check the file's first bytes.
function looksLikeImage(b: Buffer) {
  if (b.length < 12) return false;
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const webp = b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  return jpeg || png || webp;
}

export async function uploadImageBuffer(file: Express.Multer.File | undefined, folder: string) {
  if (!file) throw new ApiError(400, "Image file is required (form field name: image)");
  if (!looksLikeImage(file.buffer)) throw new ApiError(400, "File is not a valid JPEG, PNG or WebP image");
  if (!cloudinaryReady) throw new ApiError(503, "Image storage is not configured");

  return new Promise<{ url: string; publicId: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `smart-agri/${folder}`, resource_type: "image" },
      (err, result) => {
        if (err || !result) return reject(new ApiError(502, "Image upload failed"));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(file.buffer);
  });
}
