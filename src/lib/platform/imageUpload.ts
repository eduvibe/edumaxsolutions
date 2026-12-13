const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

export async function validateImageUpload(file: Blob): Promise<"size" | "type" | null> {
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) return "size";
  const type = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(type)) return "type";

  // MIME types are caller-controlled; check the file signature before forwarding it.
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (start: number, length: number) => String.fromCharCode(...header.slice(start, start + length));
  const signatureMatches = (() => {
    switch (type) {
      case "image/jpeg":
        return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      case "image/png":
        return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => header[index] === byte);
      case "image/webp":
        return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
      case "image/gif":
        return ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a";
      case "image/avif":
        return ascii(4, 4) === "ftyp" && ["avif", "avis"].includes(ascii(8, 4));
      default:
        return false;
    }
  })();

  return signatureMatches ? null : "type";
}
