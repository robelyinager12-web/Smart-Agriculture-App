import { Platform } from "react-native";
import { api } from "./api";

// Builds a multipart form with one image, for both phone and web.
export async function imageForm(uri: string, mimeType?: string | null): Promise<FormData> {
  const type = mimeType ?? "image/jpeg";
  const ext = type.split("/")[1] ?? "jpg";
  const form = new FormData();
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("image", blob, `photo.${ext}`);
  } else {
    form.append("image", { uri, name: `photo.${ext}`, type } as unknown as Blob);
  }
  return form;
}

// Sends one image to the backend, which stores it in Cloudinary. Returns the image URL.
export async function uploadImage(uri: string, mimeType?: string | null): Promise<string> {
  const form = await imageForm(uri, mimeType);
  const { data } = await api.post("/uploads/image", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
  return data.url as string;
}
