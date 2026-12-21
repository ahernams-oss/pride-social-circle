import { createFileRoute, useParams } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PostCard, type FeedPost } from "@/components/PostCard";
import { reactionsForPost } from "@/lib/post-reactions";
import { MapPin, Building2, MessageCircle, Pencil, Power, PowerOff } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAccess } from "@/lib/access-control";
import { USER_SUSPENSION_KEY, canSuspendMember } from "@/lib/comment-moderation";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { LionsAwards } from "@/components/LionsAwards";
import { BirthdayMessage } from "@/components/BirthdayMessage";
import { isBirthdayToday } from "@/lib/birthday-message";
import { ClubPicker, type ClubOption } from "@/components/ClubPicker";
import { listSignupClubs } from "@/lib/signup-clubs.functions";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { ProfileWall } from "@/components/ProfileWall";
import { canShowProfileDetails, PROFILE_DETAIL_FIELDS, profileDetailValue } from "@/lib/profile-details";


export const Route = createFileRoute("/_app/profile/$id")({
  component: ProfilePage,
  head: () => ({ meta: [
    { title: "Perfil do companheiro | Lions Connecta" },
    { name: "description", content: "Perfil, títulos do Lions, cursos e formações do companheiro no Lions Connecta." },
    { property: "og:title", content: "Perfil do companheiro | Lions Connecta" },
    { property: "og:description", content: "Conheça a trajetória, os títulos, cursos e formações do companheiro." },
    { property: "og:type", content: "profile" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function initials(n?: string | null) {
  return (n ?? "L").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

// Títulos Leonísticos oficiais (sigla — nome). O campo aceita digitação livre
// para títulos conjugados, ex.: "MJF PDG".
const LIONS_TITLES = [
  "CL — Companheiro Leão",
  "CaL — Companheira Leão",
  "DM — Domadora",
  "LEO — Companheiro Leo",
  "IP — Presidente Internacional",
  "IPIP — Past-Presidente Internacional Imediato",
  "PIP — Past-Presidente Internacional",
  "1VPI — 1º Vice-Presidente Internacional",
  "2VPI — 2º Vice-Presidente Internacional",
  "ID — Diretor Internacional",
  "PID — Past-Diretor Internacional",
  "CC — Presidente Conselho Governadores",
  "PPC — Past-Presidente Conselho de Governadores",
  "DG — Governador Distrital",
  "DGE — Governador de Distrito Eleito",
  "1VDG — 1º Vice-Governador",
  "2VDG — 2º Vice-Governador",
  "IPDG — Past-Governador Imediato",
  "PDG — Past-Governador Distrital",
  "MJF — Companheiro Melvin Jones",
  "PMJF — Companheiro de Melvin Jones Progressivo",
];

function ProfilePage() {
  const { id } = useParams({ from: "/_app/profile/$id" });
  const { user, refresh, isAdmin } = useAuth();
  const { can } = useAccess();
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspending, setSuspending] = useState(false);
  const nav = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [fullDetails, setFullDetails] = useState<Record<string, unknown> | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [editing, setEditing] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "", bio: "", club_name: "", city: "", role_in_club: "", role_in_district: "", avatar_url: "",
    birth_date: "", cep: "", logradouro: "", numero: "", complemento: "", bairro: "", estado: "",
    phone: "", email: "", lions_title: "",
  });
  const [districtRoles, setDistrictRoles] = useState<{ id: string; name: string }[]>([]);
  const [clubRoles, setClubRoles] = useState<{ id: string; name: string }[]>([]);
  const [clubs, setClubs] = useState<ClubOption[]>([]);
  const [history, setHistory] = useState<Array<{ id: string; scope: string; role_name: string; start_date: string; end_date: string | null }>>([]);
  const [newHist, setNewHist] = useState<{ scope: "club" | "district"; role_name: string; start_date: string; end_date: string }>({ scope: "club", role_name: "", start_date: "", end_date: "" });
  const [educations, setEducations] = useState<Array<{ id: string; institution: string; course: string; level: string; year_start: number | null; year_end: number | null }>>([]);
  const [newEdu, setNewEdu] = useState({ institution: "", course: "", level: "", year_start: "", year_end: "" });
  const isMe = user?.id === id;

  const load = useCallback(async () => {
    const [publicProfile, detailsResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
      supabase.rpc("profile_full_details", { _user_id: id }),
    ]);
    const details = canShowProfileDetails(detailsResult.data) ? detailsResult.data : null;
    setFullDetails(details);
    if (detailsResult.error) toast.error("Não foi possível consultar os dados completos do perfil.");
    const p = publicProfile.data ?? (details as typeof publicProfile.data);
    setProfile(p);
    if (p) setForm({
      full_name: p.full_name, bio: p.bio, club_name: p.club_name, city: p.city,
      role_in_club: p.role_in_club, role_in_district: p.role_in_district ?? "",
      avatar_url: (p as any).avatar_url ?? "",
      birth_date: (p as any).birth_date ?? "",
      cep: (p as any).cep ?? "",
      logradouro: (p as any).logradouro ?? "",
      numero: (p as any).numero ?? "",
      complemento: (p as any).complemento ?? "",
      bairro: (p as any).bairro ?? "",
      estado: (p as any).estado ?? "",
      phone: (p as any).phone ?? "",
      email: (p as any).email ?? "",
      lions_title: (p as any).lions_title ?? "",
    });

    const [{ data: dr }, { data: cr }, { data: hist }, { data: edus }, clubList] = await Promise.all([
      supabase.from("district_roles").select("id, name").order("name"),
      supabase.from("club_roles").select("id, name").order("name"),
      supabase.from("user_role_history").select("id, scope, role_name, start_date, end_date").eq("user_id", id).order("start_date", { ascending: false }),
      supabase.from("profile_educations" as any).select("id, institution, course, level, year_start, year_end").eq("user_id", id).order("year_start", { ascending: false }),
      listSignupClubs().catch(() => [] as ClubOption[]),
    ]);
    setDistrictRoles(dr ?? []);
    setClubRoles(cr ?? []);
    setClubs(clubList ?? []);
    setHistory((hist ?? []) as any);
    setEducations((edus ?? []) as any);

    const { data: rows } = await supabase
      .from("posts").select("id, author_id, content, image_url, created_at, hidden_at")
      .eq("author_id", id).order("created_at", { ascending: false });
    const list = rows ?? [];
    const postIds = list.map((x) => x.id);
    const [{ data: reactions, error: reactionError }, { data: cmts }] = await Promise.all([
      postIds.length ? supabase.rpc("post_reaction_summary", { _post_ids: postIds }) : Promise.resolve({ data: [], error: null }),
      postIds.length ? supabase.from("post_comments").select("post_id").in("post_id", postIds) : Promise.resolve({ data: [] as any[] }),
    ]);
    if (reactionError) { toast.error("Não foi possível carregar as reações. Tente novamente."); return; }
    const ccount = new Map<string, number>();
    (cmts ?? []).forEach((c: any) => ccount.set(c.post_id, (ccount.get(c.post_id) ?? 0) + 1));

    setPosts(list.map((x) => ({
      ...x,
      author: p ? { full_name: p.full_name, avatar_url: p.avatar_url, club_name: p.club_name } : null,
      ...reactionsForPost(reactions ?? [], x.id),
      comments_count: ccount.get(x.id) ?? 0,
    })) as FeedPost[]);
  }, [id, user]);

  useEffect(() => { load(); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("profiles").update({
      full_name: form.full_name, bio: form.bio, club_name: form.club_name,
      city: form.city, role_in_club: form.role_in_club, role_in_district: form.role_in_district,
      avatar_url: form.avatar_url || null,
      birth_date: form.birth_date || null,
      cep: form.cep, logradouro: form.logradouro, numero: form.numero,
      complemento: form.complemento, bairro: form.bairro, estado: form.estado,
      phone: form.phone, email: form.email,
      lions_title: form.lions_title.trim() || null,
    } as any).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Perfil atualizado");
    setEditing(false);
    await load();
    if (isMe) await refresh();
  };

  const lookupCep = async (raw: string) => {
    const cep = raw.replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (data.erro) { toast.error("CEP não encontrado"); return; }
      setForm((f) => ({
        ...f,
        logradouro: data.logradouro ?? f.logradouro,
        bairro: data.bairro ?? f.bairro,
        city: data.localidade ?? f.city,
        estado: data.uf ?? f.estado,
      }));
    } catch {
      toast.error("Falha ao consultar CEP");
    } finally {
      setCepLoading(false);
    }
  };

  const addEducation = async () => {
    if (!user) return;
    if (!newEdu.institution || !newEdu.course) return toast.error("Preencha instituição e curso");
    const { error } = await supabase.from("profile_educations" as any).insert({
      user_id: id,
      institution: newEdu.institution,
      course: newEdu.course,
      level: newEdu.level,
      year_start: newEdu.year_start ? Number(newEdu.year_start) : null,
      year_end: newEdu.year_end ? Number(newEdu.year_end) : null,
    });
    if (error) return toast.error(error.message);
    toast.success("Formação adicionada");
    setNewEdu({ institution: "", course: "", level: "", year_start: "", year_end: "" });
    await load();
  };

  const removeEducation = async (eid: string) => {
    const { error } = await supabase.from("profile_educations" as any).delete().eq("id", eid);
    if (error) return toast.error(error.message);
    await load();
  };


  const addHistory = async () => {
    if (!user) return;
    if (!newHist.role_name || !newHist.start_date) return toast.error("Preencha cargo e data inicial");
    if (newHist.end_date && newHist.end_date < newHist.start_date) return toast.error("Data final deve ser maior ou igual à inicial");
    const { error } = await supabase.from("user_role_history").insert({
      user_id: id, scope: newHist.scope, role_name: newHist.role_name,
      start_date: newHist.start_date, end_date: newHist.end_date || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Período adicionado");
    setNewHist({ scope: "club", role_name: "", start_date: "", end_date: "" });
    await load();
  };

  const removeHistory = async (hid: string) => {
    const { error } = await supabase.from("user_role_history").delete().eq("id", hid);
    if (error) return toast.error(error.message);
    await load();
  };



  const startDM = async () => {
    if (!user || isMe) return;
    const { data: convId, error } = await supabase.rpc("get_or_create_direct_conversation", {
      _target_user_id: id,
    });
    if (error || !convId) {
      toast.error(error?.message ?? "Não foi possível iniciar a conversa");
      return;
    }
    nav({ to: "/messages", search: { c: convId } });
  };

  if (!profile) return <p className="py-12 text-center text-muted-foreground">Carregando perfil...</p>;

  const completenessFields: Array<{ label: string; filled: boolean }> = [
    { label: "Foto de perfil", filled: !!profile.avatar_url },
    { label: "Bio", filled: !!profile.bio?.trim() },
    { label: "Telefone celular", filled: !!profile.phone?.trim() },
    { label: "E-mail", filled: !!profile.email?.trim() },
    { label: "Data de nascimento", filled: !!profile.birth_date },
    { label: "CEP", filled: !!profile.cep?.trim() },
    { label: "Logradouro", filled: !!profile.logradouro?.trim() },
    { label: "Número", filled: !!profile.numero?.trim() },
    { label: "Bairro", filled: !!profile.bairro?.trim() },
    { label: "Cidade", filled: !!profile.city?.trim() },
    { label: "Estado (UF)", filled: !!profile.estado?.trim() },
    { label: "Cargo no clube", filled: !!profile.role_in_club?.trim() },
  ];
  const missing = completenessFields.filter((f) => !f.filled);
  const canSuspend = canSuspendMember({
    hasPermission: can(USER_SUSPENSION_KEY, "approve"),
    viewerId: user?.id,
    viewerIsAdmin: isAdmin,
    targetId: id,
    targetLevel: profile.access_level,
  });
  const suspended = profile.is_active === false;
  const toggleSuspension = async () => {
    setSuspending(true);
    const { error } = await supabase.rpc("admin_set_user_active", {
      _user_id: id, _active: suspended, _reason: suspendReason.trim(),
    });
    setSuspending(false);
    if (error) return toast.error(error.message);
    toast.success(suspended ? "Usuário reativado." : "Usuário suspenso.");
    setSuspendOpen(false);
    await load();
  };
  const percent = Math.round(((completenessFields.length - missing.length) / completenessFields.length) * 100);

  return (
    <div className="space-y-4">
      {isBirthdayToday(profile.birth_date) && (
        <BirthdayMessage nome={profile.full_name ?? "Companheiro(a)"} />
      )}
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="h-32 bg-lions-gradient" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex items-end justify-between gap-4">
            <button type="button" disabled={!profile.avatar_url} aria-label="Ampliar foto de perfil" onClick={() => setAvatarOpen(true)} className="shrink-0 rounded-full enabled:cursor-zoom-in focus-visible:outline-2 focus-visible:outline-ring">
              <Avatar className="h-24 w-24 ring-4 ring-card">
                <AvatarImage src={profile.avatar_url ?? undefined} alt={`Foto de perfil de ${profile.full_name}`} />
                <AvatarFallback className="bg-primary text-2xl text-primary-foreground">{initials(profile.full_name)}</AvatarFallback>
              </Avatar>
            </button>
            <div className="flex gap-2 pb-2">
              {isMe ? (
                <Button variant="outline" onClick={() => setEditing((v) => !v)}>
                  <Pencil className="mr-2 h-4 w-4" /> {editing ? "Cancelar" : "Editar perfil"}
                </Button>
              ) : (
                <Button onClick={startDM}>
                  <MessageCircle className="mr-2 h-4 w-4" /> Mensagem
                </Button>
              )}
            </div>
          </div>
          {editing ? (
            <form onSubmit={save} className="mt-4 space-y-3">
              <div>
                <Label>Foto de perfil</Label>
                <div className="mt-1 flex items-center gap-3">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={form.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground">{initials(form.full_name)}</AvatarFallback>
                  </Avatar>
                  <Input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file || !user) return;
                      setUploading(true);
                      const ext = file.name.split(".").pop() ?? "jpg";
                      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
                      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
                      if (upErr) { toast.error(upErr.message); setUploading(false); return; }
                      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
                      setForm((f) => ({ ...f, avatar_url: data.publicUrl }));
                      setUploading(false);
                      toast.success("Foto enviada");
                    }}
                  />
                </div>
              </div>
              <div><Label>Nome</Label><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
              <div>
                <Label>Título Leonístico</Label>
                <Input
                  list="lions-title-options"
                  placeholder="Ex.: MJF PDG (títulos podem ser conjugados)"
                  value={form.lions_title}
                  onChange={(e) => setForm({ ...form, lions_title: e.target.value })}
                />
                 <datalist id="lions-title-options">
                  {LIONS_TITLES.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
                <p className="mt-1 text-xs text-muted-foreground">Escolha da lista ou digite títulos conjugados, ex.: MJF PDG.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Clube</Label>
                  <div className="mt-1">
                    <ClubPicker
                      clubs={clubs}
                      value={form.club_name}
                      onSelect={(club) => setForm((f) => ({ ...f, club_name: club.name, city: club.city || f.city }))}
                    />
                  </div>
                </div>
                <div><Label>Cidade</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Telefone Celular</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><Label>E-mail</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div>
                <Label>Cargo no clube</Label>
                <select
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.role_in_club}
                  onChange={(e) => setForm({ ...form, role_in_club: e.target.value })}
                >
                  <option value="">Nenhum</option>
                  {clubRoles.map((r) => (
                    <option key={r.id} value={r.name}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Cargo no Distrito</Label>
                <select
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.role_in_district}
                  onChange={(e) => setForm({ ...form, role_in_district: e.target.value })}
                >
                  <option value="">Nenhum</option>
                  {districtRoles.map((r) => (
                    <option key={r.id} value={r.name}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div><Label>Data de Nascimento</Label><Input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
                <div>
                  <Label>CEP</Label>
                  <Input
                    value={form.cep}
                    placeholder="00000-000"
                    disabled={cepLoading}
                    onChange={(e) => setForm({ ...form, cep: e.target.value })}
                    onBlur={(e) => lookupCep(e.target.value)}
                  />
                </div>
                <div><Label>Logradouro</Label><Input value={form.logradouro} onChange={(e) => setForm({ ...form, logradouro: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div><Label>Número</Label><Input value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} /></div>
                <div><Label>Complemento</Label><Input value={form.complemento} onChange={(e) => setForm({ ...form, complemento: e.target.value })} /></div>
                <div><Label>Bairro</Label><Input value={form.bairro} onChange={(e) => setForm({ ...form, bairro: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_120px]">
                <div><Label>Cidade (endereço)</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                <div><Label>Estado (UF)</Label><Input maxLength={2} value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value.toUpperCase() })} /></div>
              </div>
              <div><Label>Bio</Label><Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} /></div>
              <Button type="submit" disabled={uploading}>{uploading ? "Enviando..." : "Salvar"}</Button>
            </form>
          ) : (
            <>
              <h1 className="mt-3 text-2xl font-bold">{profile.full_name}</h1>
              {canSuspend && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {profile.is_active === false && (
                    <span className="rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">Conta suspensa</span>
                  )}
                  <Button
                    size="sm"
                    variant={profile.is_active === false ? "default" : "destructive"}
                    onClick={() => { setSuspendReason(""); setSuspendOpen(true); }}
                  >
                    {profile.is_active === false ? <Power className="mr-1 h-4 w-4" /> : <PowerOff className="mr-1 h-4 w-4" />}
                    {profile.is_active === false ? "Reativar usuário" : "Suspender usuário"}
                  </Button>
                </div>
              )}
              {profile.lions_title && (
                <div className="mt-1 text-sm font-medium text-gold">{profile.lions_title}</div>
              )}
              {profile.role_in_club && <div className="text-sm text-accent-foreground"><span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium">{profile.role_in_club}</span></div>}
              {profile.role_in_district && <div className="mt-1 text-sm"><span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Distrito: {profile.role_in_district}</span></div>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {profile.club_name && <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{profile.club_name}</span>}
                {profile.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{profile.city}</span>}
              </div>
              {profile.bio && <p className="mt-3 whitespace-pre-wrap text-sm text-card-foreground">{profile.bio}</p>}
            </>
          )}
        </div>
      </div>

      {profile.avatar_url && <PhotoLightbox open={avatarOpen} onOpenChange={setAvatarOpen} src={profile.avatar_url} alt={`Foto de perfil de ${profile.full_name}`} />}
      <ProfileWall key={id} userId={id} name={profile.full_name} isOwner={isMe} />

      {canShowProfileDetails(fullDetails) && (
        <section aria-label="Dados completos do perfil" className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="text-base font-semibold">Dados completos do perfil</h2>
          <p className="mt-1 text-sm text-muted-foreground">Consulta dos dados cadastrais. A edição permanece disponível apenas para o próprio usuário.</p>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PROFILE_DETAIL_FIELDS.map(([key, label]) => (
              <div key={key} className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{profileDetailValue(key, fullDetails[key])}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {isMe && (
        <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-4 shadow-sm dark:border-yellow-700 dark:bg-yellow-950/30">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-yellow-900 dark:text-yellow-200">
              Perfil {percent}% completo
            </h2>
            {missing.length > 0 && (
              <Button size="sm" variant="outline" className="border-yellow-400 text-yellow-900 dark:text-yellow-200" onClick={() => setEditing(true)}>
                <Pencil className="mr-1 h-3.5 w-3.5" /> Completar agora
              </Button>
            )}
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-yellow-200 dark:bg-yellow-900">
            <div className="h-full rounded-full bg-yellow-500 transition-all" style={{ width: `${percent}%` }} />
          </div>
          {missing.length > 0 ? (
            <p className="mt-2 text-sm text-yellow-800 dark:text-yellow-300">
              Para chegar a 100%, preencha: <strong>{missing.map((f) => f.label).join(", ")}</strong>.
            </p>
          ) : (
            <p className="mt-2 text-sm text-yellow-800 dark:text-yellow-300">Parabéns! Seu perfil está 100% completo.</p>
          )}
        </div>
      )}

      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Histórico de cargos</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum cargo registrado.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${h.scope === "district" ? "bg-primary/10 text-primary" : "bg-accent text-accent-foreground"}`}>
                    {h.scope === "district" ? "Distrito" : "Clube"}
                  </span>
                  <span className="font-medium">{h.role_name}</span>
                  <span className="text-muted-foreground">
                    {new Date(h.start_date).toLocaleDateString("pt-BR")}{h.end_date ? ` – ${new Date(h.end_date).toLocaleDateString("pt-BR")}` : " – atual"}
                  </span>
                </div>
                {isMe && (
                  <Button variant="ghost" size="sm" onClick={() => removeHistory(h.id)}>Remover</Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {isMe && (
          <div className="mt-4 grid grid-cols-1 gap-2 border-t pt-4 sm:grid-cols-[120px_1fr_160px_160px_auto]">
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={newHist.scope}
              onChange={(e) => setNewHist({ ...newHist, scope: e.target.value as "club" | "district", role_name: "" })}
            >
              <option value="club">Clube</option>
              <option value="district">Distrito</option>
            </select>
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={newHist.role_name}
              onChange={(e) => setNewHist({ ...newHist, role_name: e.target.value })}
            >
              <option value="">Selecione o cargo</option>
              {(newHist.scope === "club" ? clubRoles : districtRoles).map((r) => (
                <option key={r.id} value={r.name}>{r.name}</option>
              ))}
            </select>
            <Input type="date" placeholder="Data inicial" value={newHist.start_date} onChange={(e) => setNewHist({ ...newHist, start_date: e.target.value })} />
            <Input type="date" placeholder="Data final" value={newHist.end_date} onChange={(e) => setNewHist({ ...newHist, end_date: e.target.value })} />
            <Button onClick={addHistory}>Adicionar</Button>
          </div>
        )}
      </div>

      <section className="border-t px-1 py-4" aria-label="Títulos do Lions">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Títulos do Lions</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Carregando títulos...</p>}>
          <LionsAwards category="titulo" userId={id} compact />
        </Suspense>
      </section>

      <section className="border-t px-1 py-4" aria-label="Grande Leão">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Grande Leão</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Carregando...</p>}>
          <LionsAwards category="grande_leao" userId={id} compact />
        </Suspense>
      </section>

      <section className="border-t px-1 py-4" aria-label="Cursos">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Cursos</h2>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Carregando cursos...</p>}>
          <LionsAwards category="curso" userId={id} compact />
        </Suspense>
      </section>

      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Formações</h2>
        {educations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma formação registrada.</p>
        ) : (
          <ul className="space-y-2">
            {educations.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  {e.level && <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">{e.level}</span>}
                  <span className="font-medium">{e.course}</span>
                  <span className="text-muted-foreground">{e.institution}</span>
                  {(e.year_start || e.year_end) && (
                    <span className="text-muted-foreground">{e.year_start ?? "?"}{e.year_end ? ` – ${e.year_end}` : " – atual"}</span>
                  )}
                </div>
                {isMe && (
                  <Button variant="ghost" size="sm" onClick={() => removeEducation(e.id)}>Remover</Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {isMe && (
          <div className="mt-4 grid grid-cols-1 gap-2 border-t pt-4 sm:grid-cols-[1fr_1fr_140px_100px_100px_auto]">
            <Input placeholder="Instituição" value={newEdu.institution} onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })} />
            <Input placeholder="Curso" value={newEdu.course} onChange={(e) => setNewEdu({ ...newEdu, course: e.target.value })} />
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={newEdu.level}
              onChange={(e) => setNewEdu({ ...newEdu, level: e.target.value })}
            >
              <option value="">Nível</option>
              <option value="Ensino Médio">Ensino Médio</option>
              <option value="Técnico">Técnico</option>
              <option value="Graduação">Graduação</option>
              <option value="Pós-graduação">Pós-graduação</option>
              <option value="Mestrado">Mestrado</option>
              <option value="Doutorado">Doutorado</option>
            </select>
            <Input type="number" placeholder="Início" value={newEdu.year_start} onChange={(e) => setNewEdu({ ...newEdu, year_start: e.target.value })} />
            <Input type="number" placeholder="Fim" value={newEdu.year_end} onChange={(e) => setNewEdu({ ...newEdu, year_end: e.target.value })} />
            <Button onClick={addEducation}>Adicionar</Button>
          </div>
        )}
      </div>


      <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Publicações</h2>
      {posts.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">Nenhuma publicação ainda.</p>
      ) : (
        posts.map((p) => <PostCard key={p.id} post={p} onChange={load} />)
      )}

      <Dialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{suspended ? "Reativar usuário" : "Suspender usuário"}</DialogTitle>
            <DialogDescription>
              {suspended
                ? `${profile.full_name} voltará a poder entrar no Lions Connecta.`
                : `${profile.full_name} não conseguirá mais entrar no Lions Connecta até ser reativado.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="suspend-reason">Motivo (opcional)</Label>
            <Textarea id="suspend-reason" rows={3} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSuspendOpen(false)}>Cancelar</Button>
            <Button variant={suspended ? "default" : "destructive"} disabled={suspending} onClick={toggleSuspension}>
              {suspending ? "Salvando..." : suspended ? "Reativar" : "Suspender"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
