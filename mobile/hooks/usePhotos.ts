import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { uploadImage } from "@/services/upload";

// Picks photos from the gallery and uploads each one right away. Keeps the returned image URLs.
export function usePhotos(max: number, onError: (message: string) => void) {
  const { t } = useI18n();
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    if (images.length >= max || uploading) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      const a = res.assets[0];
      const url = await uploadImage(a.uri, a.mimeType);
      setImages((p) => [...p, url]);
    } catch (e) {
      onError(errorMessage(e, t));
    } finally {
      setUploading(false);
    }
  };

  return {
    images,
    uploading,
    canAdd: images.length < max,
    pick,
    remove: (url: string) => setImages((p) => p.filter((u) => u !== url)),
    reset: () => setImages([]),
  };
}
