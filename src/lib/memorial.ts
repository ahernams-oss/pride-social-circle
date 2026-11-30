import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type MemorialTribute = Tables<"memorial_tributes">;
export const MEMORIAL_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const MEMORIAL_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function canMemorialAction(isAdmin: boolean, canView: boolean, canAction: boolean): boolean {
  return isAdmin || (canView && canAction);
}

export function memorialPhotoError(file: Pick<File, "size" | "type">): string | null {
  if (!MEMORIAL_PHOTO_TYPES.includes(file.type as (typeof MEMORIAL_PHOTO_TYPES)[number])) {
    return "Use uma foto JPG, PNG ou WEBP.";
  }
  if (file.size > MEMORIAL_PHOTO_MAX_BYTES) {
    return `A foto deve ter no máximo 2 MB. A sua tem ${(file.size / 1024 / 1024).toFixed(1)} MB.`;
  }
  return null;
}

export async function uploadMemorialPhoto(file: File, userId: string): Promise<string> {
  const validationError = memorialPhotoError(file);
  if (validationError) throw new Error(validationError);
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("memorial-photos").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(`Não foi possível enviar a foto: ${error.message}`);
  return path;
}

export function useMemorialPhoto(path: string | null, fallbackUrl: string | null) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSignedUrl(null);
    if (!path) return () => { active = false; };
    supabase.storage.from("memorial-photos").createSignedUrl(path, 3600).then(({ data }) => {
      if (active) setSignedUrl(data?.signedUrl ?? null);
    });
    return () => { active = false; };
  }, [path]);

  return signedUrl ?? fallbackUrl;
}

export function memorialDisplayName(tribute: Pick<MemorialTribute, "full_name" | "lions_title">): string {
  const title = tribute.lions_title?.trim();
  const initials = title?.split(/\s+[—-]\s+/)[0]?.trim();
  return initials ? `${initials} ${tribute.full_name}` : tribute.full_name;
}
