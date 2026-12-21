import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { WALL_SLOTS, wallPhotoError, wallPhotoPath, type WallSlot } from "@/lib/profile-wall";

export function ProfileWall({ userId, name, isOwner }: { userId: string; name: string; isOwner: boolean }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [uploadSlot, setUploadSlot] = useState<WallSlot>(1);
  const [photo, setPhoto] = useState<{ src: string; slot: WallSlot } | null>(null);
  const [removeSlot, setRemoveSlot] = useState<WallSlot | null>(null);
  const queryKey = ["profile-wall", userId];
  const photos = useQuery({
    queryKey,
    queryFn: async () => {
      const bucket = supabase.storage.from("profile-wall");
      const { data: files, error } = await bucket.list(userId, { limit: 3, sortBy: { column: "name", order: "asc" } });
      if (error) throw error;
      return Promise.all(WALL_SLOTS.map(async (slot) => {
        if (!files.some((file) => file.name === String(slot))) return { slot, src: "" };
        const { data, error: urlError } = await bucket.createSignedUrl(wallPhotoPath(userId, slot), 3600);
        if (urlError) throw urlError;
        return { slot, src: data.signedUrl };
      }));
    },
    staleTime: 0,
    refetchInterval: 30 * 60 * 1000,
  });
  const change = useMutation({
    mutationFn: async ({ slot, file }: { slot: WallSlot; file?: File }) => {
      if (!isOwner) throw new Error("Você só pode alterar o seu mural.");
      const bucket = supabase.storage.from("profile-wall");
      const path = wallPhotoPath(userId, slot);
      const result = file
        ? await bucket.upload(path, file, { upsert: true, contentType: file.type, cacheControl: "0" })
        : await bucket.remove([path]);
      if (result.error) throw result.error;
      return Boolean(file);
    },
    onSuccess: async (uploaded) => {
      await queryClient.invalidateQueries({ queryKey });
      setRemoveSlot(null);
      toast.success(uploaded ? "Foto salva no mural." : "Foto removida do mural.");
    },
    onError: () => toast.error("Não foi possível alterar a foto do mural. Tente novamente."),
  });
  const count = photos.data?.filter((entry) => entry.src).length ?? 0;

  return <section className="rounded-xl border bg-card p-4 shadow-sm" aria-label="Fotos do mural">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fotos do mural</h2>
      <span className="text-sm text-muted-foreground">{count}/3 fotos</span>
    </div>
    {isOwner && <p className="mb-3 text-sm text-muted-foreground">Guarde até três fotos especiais. JPG, PNG ou WebP, até 5 MB cada.</p>}
    {photos.isPending ? <p className="text-sm text-muted-foreground">Carregando fotos...</p> : photos.isError ? (
      <div><p className="text-sm text-destructive">Não foi possível carregar o mural.</p><Button variant="outline" onClick={() => photos.refetch()}>Tentar novamente</Button></div>
    ) : <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {WALL_SLOTS.map((slot) => {
        const src = photos.data?.find((entry) => entry.slot === slot)?.src;
        return <div key={slot} className="overflow-hidden rounded-lg border bg-background">
          {src ? <button type="button" className="block aspect-[4/3] w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Ampliar foto ${slot} do mural`} onClick={() => setPhoto({ src, slot })}>
            <img src={src} alt={`Foto ${slot} do mural de ${name}`} width={640} height={480} loading="lazy" className="h-full w-full object-cover" />
          </button> : <div className="flex aspect-[4/3] items-center justify-center bg-muted/40 text-sm text-muted-foreground">{isOwner ? `Espaço para foto ${slot}` : "Sem foto"}</div>}
          {isOwner && <div className="flex flex-wrap gap-2 p-2">
            <Button size="sm" variant="outline" disabled={change.isPending} onClick={() => { setUploadSlot(slot); input.current?.click(); }}>
              <ImagePlus className="mr-1 h-4 w-4" />{src ? `Trocar foto ${slot}` : `Adicionar foto ${slot}`}
            </Button>
            {src && <Button size="sm" variant="ghost" className="text-destructive" aria-label={`Remover foto ${slot}`} disabled={change.isPending} onClick={() => setRemoveSlot(slot)}><Trash2 className="h-4 w-4" /></Button>}
          </div>}
        </div>;
      })}
    </div>}
    {change.isPending && <p role="status" className="mt-2 text-sm text-muted-foreground">Salvando mural...</p>}
    {isOwner && <input ref={input} type="file" className="hidden" aria-label="Enviar foto do mural" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      const error = wallPhotoError(file);
      if (error) { toast.error(error); return; }
      change.mutate({ slot: uploadSlot, file });
    }} />}
    {photo && <PhotoLightbox open onOpenChange={(open) => { if (!open) setPhoto(null); }} src={photo.src} alt={`Foto ${photo.slot} do mural de ${name}`} />}
    <Dialog open={removeSlot !== null} onOpenChange={(open) => { if (!open && !change.isPending) setRemoveSlot(null); }}>
      <DialogContent><DialogHeader><DialogTitle>Remover foto do mural?</DialogTitle><DialogDescription>Esse espaço ficará livre para você adicionar outra foto.</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" disabled={change.isPending} onClick={() => setRemoveSlot(null)}>Cancelar</Button><Button variant="destructive" disabled={change.isPending} onClick={() => { if (removeSlot) change.mutate({ slot: removeSlot }); }}>Remover foto</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </section>;
}