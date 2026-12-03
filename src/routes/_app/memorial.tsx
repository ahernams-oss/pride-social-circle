import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays, Flower2, Heart, Landmark, MapPin, Pencil, Plus, Quote, Search, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAccess } from "@/lib/access-control";
import { useAuth } from "@/lib/auth-context";
import {
  canMemorialAction, memorialDisplayName, memorialPhotoError, uploadMemorialPhoto, useMemorialPhoto,
  type MemorialTribute,
} from "@/lib/memorial";
import { AssociadoCombobox } from "@/components/AssociadoCombobox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PaginationControls, usePagination } from "@/components/Pagination";

export const Route = createFileRoute("/_app/memorial")({
  component: MemorialPage,
  head: () => ({ meta: [
    { title: "Memorial | Lions Connecta" },
    { name: "description", content: "Homenagens e memórias dos companheiros Lions do Distrito LC-11." },
    { property: "og:title", content: "Memorial | Lions Connecta" },
    { property: "og:description", content: "Um espaço de respeito, gratidão e memória aos companheiros que deixaram seu legado de serviço." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Member = {
  id: string;
  full_name: string;
  lions_title: string | null;
  club_name: string;
  city: string;
  birth_date: string | null;
  avatar_url: string | null;
};

type FormState = {
  member_id: string;
  full_name: string;
  lions_title: string;
  club_name: string;
  city: string;
  birth_date: string;
  death_date: string;
  avatar_url: string;
  photo_path: string | null;
  tribute: string;
};

const emptyForm = (): FormState => ({
  member_id: "", full_name: "", lions_title: "", club_name: "", city: "", birth_date: "",
  death_date: "", avatar_url: "", photo_path: null, tribute: "",
});

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "L";
}

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");
}

function TributeCard({
  tribute, canEdit, canDelete, saving, onEdit, onDelete,
}: {
  tribute: MemorialTribute;
  canEdit: boolean;
  canDelete: boolean;
  saving: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const photoUrl = useMemorialPhoto(tribute.photo_path, tribute.avatar_url);
  const birth = formatDate(tribute.birth_date);
  const death = formatDate(tribute.death_date);

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="h-1.5 bg-gold" />
      <div className="flex-1 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <Flower2 className="h-4 w-4 text-gold" /> Em memória
          </div>
          {(canEdit || canDelete) && (
            <div className="flex shrink-0 gap-1">
              {canEdit && (
                <Button type="button" variant="ghost" size="icon" disabled={saving} onClick={onEdit} aria-label={`Editar homenagem a ${tribute.full_name}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {canDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="ghost" size="icon" disabled={saving} aria-label={`Excluir homenagem a ${tribute.full_name}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir esta homenagem?</AlertDialogTitle>
                      <AlertDialogDescription>
                        A homenagem a {tribute.full_name} será removida do Memorial. Esta ação não pode ser desfeita.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={onDelete}>Excluir homenagem</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col items-center text-center">
          <div className="rounded-full bg-muted p-1.5 ring-2 ring-gold/50">
            <Avatar className="h-28 w-28 sm:h-32 sm:w-32">
              <AvatarImage src={photoUrl ?? undefined} alt={`Foto de ${tribute.full_name}`} className="object-cover" />
              <AvatarFallback className="bg-navy text-2xl text-navy-foreground">{initials(tribute.full_name)}</AvatarFallback>
            </Avatar>
          </div>
          <h2 className="mt-4 text-2xl font-semibold text-navy">{memorialDisplayName(tribute)}</h2>
          {tribute.lions_title && <p className="mt-1 text-sm font-medium text-muted-foreground">{tribute.lions_title}</p>}
          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <p className="flex items-center justify-center gap-1.5"><Landmark className="h-4 w-4 text-gold" />{tribute.club_name}</p>
            {tribute.city && <p className="flex items-center justify-center gap-1.5"><MapPin className="h-4 w-4" />{tribute.city}</p>}
          </div>
          {(birth || death) && (
            <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4 text-gold" />
              {birth ?? "Nascimento não informado"} <span aria-hidden>—</span> {death ?? "—"}
            </p>
          )}
        </div>

        <div className="my-6 flex items-center gap-3" aria-hidden>
          <div className="h-px flex-1 bg-border" /><Heart className="h-4 w-4 text-gold" /><div className="h-px flex-1 bg-border" />
        </div>
        <Quote className="mb-2 h-6 w-6 text-gold" aria-hidden />
        <p className="whitespace-pre-wrap text-[15px] leading-7 text-card-foreground">{tribute.tribute}</p>
      </div>
      <footer className="border-t bg-muted/40 px-5 py-3 text-center text-xs text-muted-foreground sm:px-7">
        Seu legado de companheirismo e serviço permanece em nossos corações.
      </footer>
    </article>
  );
}

function MemorialPage() {
  const { user, isAdmin } = useAuth();
  const { can, loading: accessLoading } = useAccess();
  const canView = can("memorial", "view");
  const mayCreate = canMemorialAction(isAdmin, canView, can("memorial", "create"));
  const mayEdit = canMemorialAction(isAdmin, canView, can("memorial", "edit"));
  const mayDelete = canMemorialAction(isAdmin, canView, can("memorial", "delete"));
  const [tributes, setTributes] = useState<MemorialTribute[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [tributeResult, memberResult] = await Promise.all([
      supabase.from("memorial_tributes").select("*").order("death_date", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("profiles").select("id, full_name, lions_title, club_name, city, birth_date, avatar_url").eq("status", "approved").order("full_name"),
    ]);
    if (tributeResult.error) toast.error(`Não foi possível carregar o Memorial: ${tributeResult.error.message}`);
    else setTributes(tributeResult.data ?? []);
    if (!memberResult.error) setMembers((memberResult.data ?? []) as Member[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!accessLoading && canView) void load();
  }, [accessLoading, canView, load]);

  const filtered = useMemo(() => {
    const term = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (!term) return tributes;
    return tributes.filter((item) => [item.full_name, item.lions_title, item.club_name, item.city]
      .filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(term));
  }, [query, tributes]);

  const tributePage = usePagination(filtered);

  useEffect(() => { tributePage.resetPage(); }, [query, tributePage.resetPage]);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm());
    setPhoto(null);
  };

  const openNew = () => {
    resetForm();
    setOpen(true);
  };

  const selectMember = (id: string) => {
    const member = members.find((item) => item.id === id);
    if (!member) {
      setForm((current) => ({ ...current, member_id: "" }));
      return;
    }
    setForm((current) => ({
      ...current,
      member_id: member.id,
      full_name: member.full_name,
      lions_title: member.lions_title ?? "",
      club_name: member.club_name,
      city: member.city,
      birth_date: member.birth_date ?? "",
      avatar_url: member.avatar_url ?? "",
    }));
  };

  const startEdit = (tribute: MemorialTribute) => {
    setEditingId(tribute.id);
    setForm({
      member_id: tribute.member_id ?? "",
      full_name: tribute.full_name,
      lions_title: tribute.lions_title ?? "",
      club_name: tribute.club_name,
      city: tribute.city,
      birth_date: tribute.birth_date ?? "",
      death_date: tribute.death_date,
      avatar_url: tribute.avatar_url ?? "",
      photo_path: tribute.photo_path,
      tribute: tribute.tribute,
    });
    setPhoto(null);
    setOpen(true);
  };

  const choosePhoto = (file: File | null) => {
    if (!file) return setPhoto(null);
    const error = memorialPhotoError(file);
    if (error) {
      toast.error(error);
      return;
    }
    setPhoto(file);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || (editingId ? !mayEdit : !mayCreate)) return;
    if (!form.full_name.trim() || !form.club_name.trim() || !form.death_date || !form.tribute.trim()) {
      return toast.error("Preencha nome, clube, data do falecimento e a mensagem de homenagem.");
    }
    if (form.birth_date && form.birth_date > form.death_date) {
      return toast.error("A data de nascimento deve ser anterior à data do falecimento.");
    }
    setSaving(true);
    const previousPath = form.photo_path;
    try {
      const photoPath = photo ? await uploadMemorialPhoto(photo, user.id) : form.photo_path;
      const payload = {
        member_id: form.member_id || null,
        full_name: form.full_name.trim(),
        lions_title: form.lions_title.trim() || null,
        club_name: form.club_name.trim(),
        city: form.city.trim(),
        birth_date: form.birth_date || null,
        death_date: form.death_date,
        avatar_url: form.avatar_url || null,
        photo_path: photoPath,
        tribute: form.tribute.trim(),
      };
      const result = editingId
        ? await supabase.from("memorial_tributes").update(payload).eq("id", editingId).select("id").single()
        : await supabase.from("memorial_tributes").insert({ ...payload, created_by: user.id }).select("id").single();
      if (result.error) throw result.error;
      if (photo && previousPath && previousPath !== photoPath) {
        await supabase.storage.from("memorial-photos").remove([previousPath]);
      }
      toast.success(editingId ? "Homenagem atualizada." : "Homenagem publicada no Memorial.");
      setOpen(false);
      resetForm();
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a homenagem.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (tribute: MemorialTribute) => {
    if (!mayDelete) return;
    setSaving(true);
    const { error } = await supabase.from("memorial_tributes").delete().eq("id", tribute.id);
    if (error) {
      toast.error(error.message);
    } else {
      if (tribute.photo_path) await supabase.storage.from("memorial-photos").remove([tribute.photo_path]);
      toast.success("Homenagem removida do Memorial.");
      await load();
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl bg-navy text-navy-foreground shadow-sm">
        <div className="border-l-4 border-gold px-5 py-7 sm:px-8 sm:py-9">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                <Flower2 className="h-5 w-5" /> Distrito LC-11
              </div>
              <h1 className="text-3xl font-semibold sm:text-4xl">Memorial</h1>
              <p className="mt-3 text-sm leading-6 text-navy-foreground/80 sm:text-base">
                Um espaço de respeito e gratidão para celebrar a vida, o companheirismo e o legado de serviço dos Leões que partiram.
              </p>
            </div>
            {mayCreate && (
              <Button type="button" onClick={openNew} className="shrink-0 bg-gold text-gold-foreground hover:bg-gold/90">
                <Plus className="mr-2 h-4 w-4" /> Publicar homenagem
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {tributes.length === 1 ? "1 homenagem registrada" : `${tributes.length} homenagens registradas`}
        </p>
        <div className="relative sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => { setQuery(event.target.value); tributePage.resetPage(); }} placeholder="Buscar nome ou clube..." className="pl-9" aria-label="Buscar no Memorial" />
        </div>
      </div>

      {loading ? (
        <p className="rounded-xl border bg-card p-12 text-center text-sm text-muted-foreground">Carregando homenagens...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border bg-card px-6 py-14 text-center">
          <Flower2 className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 text-lg font-semibold">{query ? "Nenhuma homenagem encontrada" : "O Memorial está pronto para receber a primeira homenagem"}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {query ? "Tente outro nome, clube ou cidade." : "As histórias e memórias publicadas aqui manterão vivo o legado de cada companheiro."}
          </p>
          {!query && mayCreate && <Button type="button" variant="outline" className="mt-5" onClick={openNew}><Plus className="mr-2 h-4 w-4" />Publicar homenagem</Button>}
        </div>
      ) : (
        <>
        <div className="grid items-stretch gap-5 xl:grid-cols-2">
          {tributePage.pageItems.map((tribute) => (
            <TributeCard key={tribute.id} tribute={tribute} canEdit={mayEdit} canDelete={mayDelete} saving={saving}
              onEdit={() => startEdit(tribute)} onDelete={() => void remove(tribute)} />
          ))}
        </div>
        <PaginationControls
          currentPage={tributePage.currentPage}
          totalPages={tributePage.totalPages}
          shownFrom={tributePage.shownFrom}
          shownTo={tributePage.shownTo}
          total={tributePage.total}
          onPage={tributePage.setPage}
        />
        </>
      )}

      <Dialog open={open} onOpenChange={(next) => { if (!saving) { setOpen(next); if (!next) resetForm(); } }}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar homenagem" : "Publicar homenagem"}</DialogTitle>
            <DialogDescription>Registre com carinho a memória e o legado do companheiro.</DialogDescription>
          </DialogHeader>
          <form id="memorial-form" onSubmit={save} className="space-y-4">
            <div>
              <Label>Companheiro cadastrado</Label>
              <AssociadoCombobox items={members} value={form.member_id} onChange={selectMember} placeholder="Selecione para preencher os dados automaticamente..." />
              <p className="mt-1 text-xs text-muted-foreground">A seleção é opcional; os dados abaixo podem ser ajustados ou preenchidos manualmente.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="memorial-name">Nome completo *</Label><Input id="memorial-name" required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} /></div>
              <div><Label htmlFor="memorial-title">Título Leonístico</Label><Input id="memorial-title" value={form.lions_title} onChange={(event) => setForm({ ...form, lions_title: event.target.value })} placeholder="Ex.: MJF PDG" /></div>
              <div><Label htmlFor="memorial-club">Clube *</Label><Input id="memorial-club" required value={form.club_name} onChange={(event) => setForm({ ...form, club_name: event.target.value })} /></div>
              <div><Label htmlFor="memorial-city">Cidade</Label><Input id="memorial-city" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></div>
              <div><Label htmlFor="memorial-birth">Data de nascimento</Label><Input id="memorial-birth" type="date" value={form.birth_date} onChange={(event) => setForm({ ...form, birth_date: event.target.value })} /></div>
              <div><Label htmlFor="memorial-death">Data do falecimento *</Label><Input id="memorial-death" type="date" required value={form.death_date} onChange={(event) => setForm({ ...form, death_date: event.target.value })} /></div>
            </div>
            <div>
              <Label htmlFor="memorial-photo">Foto da homenagem</Label>
              <Input id="memorial-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { choosePhoto(event.target.files?.[0] ?? null); event.target.value = ""; }} />
              <p className="mt-1 text-xs text-muted-foreground">JPG, PNG ou WEBP, até 2 MB. Sem uma nova foto, usamos a foto do perfil do companheiro.</p>
              {(photo || form.photo_path) && <p className="mt-1 text-xs font-medium text-primary">{photo ? `Nova foto: ${photo.name}` : "Foto personalizada já anexada."}</p>}
            </div>
            <div>
              <Label htmlFor="memorial-message">Mensagem de homenagem *</Label>
              <Textarea id="memorial-message" required rows={8} value={form.tribute} onChange={(event) => setForm({ ...form, tribute: event.target.value })}
                placeholder="Escreva uma mensagem que celebre a vida, as conquistas, o companheirismo e o legado de serviço deste Leão..." />
            </div>
          </form>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={() => { setOpen(false); resetForm(); }}>Cancelar</Button>
            <Button type="submit" form="memorial-form" disabled={saving}>{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Publicar homenagem"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
