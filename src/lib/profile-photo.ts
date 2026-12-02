export function profilePhotoError(file: { type: string; size: number }): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Pilih foto JPG, PNG, atau WebP.";
  }
  if (file.size > 5 * 1024 * 1024) {
    return "Ukuran foto maksimal 5 MB.";
  }
  return null;
}