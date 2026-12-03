import { asyncHandler } from "../utils/asyncHandler";
import { uploadImageBuffer } from "../services/upload.service";

export const image = asyncHandler(async (req, res) =>
  res.status(201).json(await uploadImageBuffer(req.file, "general")));
