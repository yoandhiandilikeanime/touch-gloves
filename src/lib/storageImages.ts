const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["image/avif", "avif"],
]);

export type ImageBucket = "avatars" | "training-photos";

export function imageError(file: File) {
  if (!file.size) return "This image is empty. Choose another file.";
  if (file.size > 5 * 1024 * 1024) return "Choose an image that is 5 MB or smaller.";
  if (!extensions.has(file.type)) return "Choose a JPEG, PNG, WebP, GIF, or AVIF image.";
}

export function imageExtension(file: File) {
  const error = imageError(file);
  if (error) throw new Error(error);
  return extensions.get(file.type);
}

export function publicImageUrl(value: string | null | undefined, bucket: ImageBucket) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!projectUrl || !value) return undefined;

  try {
    const url = new URL(value);
    const base = new URL(`${projectUrl.replace(/\/+$/, "")}/storage/v1/object/public/${bucket}/`);
    if (url.origin === base.origin && url.pathname.startsWith(base.pathname) && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    return undefined;
  }
}
