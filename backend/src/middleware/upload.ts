import multer from "multer";
import { ApiError } from "../utils/apiError";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

// Memory storage, one image per request, 5 MB max.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, "Only JPEG, PNG or WebP images are allowed")),
}).single("image");
