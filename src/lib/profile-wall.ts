export const WALL_SLOTS = [1, 2, 3] as const;
export type WallSlot = (typeof WALL_SLOTS)[number];
export const WALL_MAX_BYTES = 5 * 1024 * 1024;

export function wallPhotoPath(userId: string, slot: number): string {
  if (!WALL_SLOTS.some((value) => value === slot)) throw new Error("O mural permite apenas três fotos.");
  return `${userId}/${slot}`;
}

export function wallPhotoError(file: { size: number; type: string }): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Escolha uma foto JPG, PNG ou WebP.";
  if (file.size > WALL_MAX_BYTES) return "A foto deve ter no máximo 5 MB.";
  return null;
}