import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { tituloSiglas } from "@/lib/vf-credencial";
import { fetchGovernorSignatureData } from "@/lib/birthday-message";
import { IdllCertificate, type IdllSigner } from "@/components/IdllCertificate";
import { SignaturePad } from "@/components/SignaturePad";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GraduationCap, PenLine, Plus, Printer, Trash2, UserPlus, Crown } from "lucide-react";
import { toast } from "sonner";
import { PaginationControls, usePagination } from "@/components/Pagination";

export const Route = createFileRoute("/_app/idll")({
  component: IdllPage,
  head: () => ({
    meta: [
      { title: "Certificados IDLL | Lions Connecta" },
      { name: "description", content: "Certificados do Instituto Distrital de Liderança Leonística com assinatura do Governador e instrutores." },
      { property: "og:title", content: "Certificados IDLL | Lions Connecta" },
      { property: "og:description", content: "Certificados do IDLL assinados digitalmente pelo Governador e instrutores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Parisienne&display=swap" }],
  }),
});

type Edition = { id: string; title: string; body: string; place_date: string; created_at: string };
type Signer = IdllSigner & { edition_id: string; user_id: string; signed_at: string | null };
type Participant = { id: string; edition_id: string; user_id: string; display_name: string };

function printCertificate(id: string) {
  document.querySelectorAll(".idll-print").forEach((el) => el.classList.remove("idll-print"));
  document.getElementById(id)?.classList.add("idll-print");
  window.print();
}

function IdllPage() {
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["idll", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [e, s, p] = await Promise.all([
        supabase.from("idll_editions").select("*").order("created_at", { ascending: false }),
        supabase.from("idll_signers").select("*").order("order_index"),
        supabase.from("idll_participants").select("*").order("display_name"),
      ]);
      if (e.error) throw e.error;
      return { editions: (e.data ?? []) as Edition[], signers: (s.data ?? []) as Signer[], participants: (p.data ?? []) as Participant[] };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["idll"] });
  const [signing, setSigning] = useState<Signer | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;
  const editions = data?.editions ?? [];
  const signers = data?.signers ?? [];
  const participants = data?.participants ?? [];
  const edById = new Map(editions.map((e) => [e.id, e]));
  const mySigns = signers.filter((s) => s.user_id === user.id);
  const myCerts = participants.filter((p) => p.user_id === user.id);

  const saveSignature = async (dataUrl: string) => {
    if (!signing) return;
    setSaving(true);
    const { error } = await supabase.from("idll_signers").update({ signature_data: dataUrl }).eq("id", signing.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Certificado assinado");
    setSigning(null);
    refresh();
  };

  return (
    <div className="space-y-6">
      <style>{`@media print { @page { size: A4 landscape; margin: 0 } body * { visibility: hidden !important } .idll-print, .idll-print * { visibility: visible !important } .idll-print { position: fixed !important; inset: 0 !important; width: 100vw !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important } }`}</style>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight"><GraduationCap className="h-6 w-6 text-primary" /> Certificados IDLL</h1>
        <p className="text-sm text-muted-foreground">Instituto Distrital de Liderança Leonística</p>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}

      {mySigns.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-lg">Minhas assinaturas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {mySigns.map((s) => (
              <div key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <div className="truncate font-medium">{edById.get(s.edition_id)?.title}</div>
                  <div className="text-xs text-muted-foreground">Como: {s.role_label.split("\n")[0]}</div>
                </div>
                {s.signature_data
                  ? <div className="flex items-center gap-2"><Badge variant="secondary">Assinado</Badge><Button size="sm" variant="ghost" onClick={() => setSigning(s)}>Refazer</Button></div>
                  : <Button size="sm" onClick={() => setSigning(s)}><PenLine className="h-4 w-4" /> Assinar</Button>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {myCerts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Meus certificados</h2>
          {myCerts.map((p) => {
            const ed = edById.get(p.edition_id);
            if (!ed) return null;
            const eds = signers.filter((s) => s.edition_id === ed.id);
            const pending = eds.filter((s) => !s.signature_data).length;
            return (
              <div key={p.id} className="space-y-2">
                <IdllCertificate printId={`cert-${p.id}`} name={p.display_name} body={ed.body} placeDate={ed.place_date} signers={eds} />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground">{pending ? `Aguardando ${pending} assinatura(s)` : "Todas as assinaturas registradas"}</span>
                  <Button variant="outline" onClick={() => printCertificate(`cert-${p.id}`)}><Printer className="h-4 w-4" /> Imprimir / salvar PDF</Button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {!isLoading && !isAdmin && !mySigns.length && !myCerts.length && (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Você ainda não tem certificados do IDLL.</CardContent></Card>
      )}

      {isAdmin && <AdminIdll editions={editions} signers={signers} participants={participants} onChange={refresh} userId={user.id} />}

      <Dialog open={!!signing} onOpenChange={(o) => !o && setSigning(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Desenhe sua assinatura</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Ela será aplicada em todos os certificados de "{signing && edById.get(signing.edition_id)?.title}".</p>
          <SignaturePad onSave={saveSignature} saving={saving} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

type Member = { id: string; full_name: string; lions_title: string | null };
const signedName = (m: Member) => { const s = tituloSiglas(m.lions_title); return s ? `${s} ${m.full_name}` : m.full_name; };

function AdminIdll({ editions, signers, participants, onChange, userId }: { editions: Edition[]; signers: Signer[]; participants: Participant[]; onChange: () => void; userId: string }) {
  const { data: members = [] } = useQuery({
    queryKey: ["idll-members"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id,full_name,lions_title").eq("status", "approved").eq("is_active", true).order("full_name");
      return (data ?? []) as Member[];
    },
  });
  const [form, setForm] = useState({ title: "", body: "", place_date: "" });
  const [open, setOpen] = useState<string | null>(null);
  const editionPage = usePagination(editions);

  const create = async () => {
    if (!form.title.trim()) { toast.error("Informe o nome da turma"); return; }
    const { data, error } = await supabase.from("idll_editions").insert({ title: form.title.trim(), body: form.body.trim(), place_date: form.place_date.trim(), created_by: userId }).select("id").single();
    if (error) { toast.error(error.message); return; }
    setForm({ title: "", body: "", place_date: "" });
    setOpen(data.id);
    toast.success("Turma criada");
    onChange();
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Administração</h2>
      <Card>
        <CardHeader><CardTitle className="text-base">Nova turma do IDLL</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1"><Label>Nome da turma *</Label><Input placeholder="VII IDLL — Cachoeiro de Itapemirim" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="space-y-1"><Label>Texto do certificado (após o nome)</Label><Textarea rows={3} placeholder="participou do VII Instituto Distrital de Liderança Leonística, realizado nos dias ..." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <div className="space-y-1"><Label>Local e data</Label><Input placeholder="Cachoeiro de Itapemirim, 29 de Novembro de 2026." value={form.place_date} onChange={(e) => setForm({ ...form, place_date: e.target.value })} /></div>
          <div className="flex justify-end"><Button onClick={create}><Plus className="h-4 w-4" /> Criar turma</Button></div>
        </CardContent>
      </Card>

      {editionPage.pageItems.map((ed) => (
        <EditionAdmin key={ed.id} ed={ed} open={open === ed.id} onToggle={() => setOpen(open === ed.id ? null : ed.id)}
          signers={signers.filter((s) => s.edition_id === ed.id)} participants={participants.filter((p) => p.edition_id === ed.id)}
          members={members} onChange={onChange} />
      ))}
      <PaginationControls
        currentPage={editionPage.currentPage}
        totalPages={editionPage.totalPages}
        shownFrom={editionPage.shownFrom}
        shownTo={editionPage.shownTo}
        total={editionPage.total}
        onPage={editionPage.setPage}
      />
    </section>
  );
}

function EditionAdmin({ ed, open, onToggle, signers, participants, members, onChange }: { ed: Edition; open: boolean; onToggle: () => void; signers: Signer[]; participants: Participant[]; members: Member[]; onChange: () => void }) {
  const [sMember, setSMember] = useState("");
  const [sRole, setSRole] = useState("Instrutor do IDLL");
  const [pMember, setPMember] = useState("");
  const signerPage = usePagination(signers);
  const participantPage = usePagination(participants);
  const signed = signers.filter((s) => s.signature_data).length;

  const addSigner = async (memberId: string, role: string) => {
    const m = members.find((x) => x.id === memberId);
    if (!m) { toast.error("Escolha um companheiro"); return; }
    const { error } = await supabase.from("idll_signers").insert({ edition_id: ed.id, user_id: m.id, display_name: signedName(m), role_label: role.trim(), order_index: signers.length });
    if (error) { toast.error(error.message); return; }
    setSMember("");
    onChange();
  };
  const addGovernor = async () => {
    const { data: roles } = await supabase.from("district_roles").select("name,assigned_user_id");
    const row = (roles ?? []).find((r) => /governador/i.test(r.name) && !/vice|eleito|past/i.test(r.name) && r.assigned_user_id);
    if (!row?.assigned_user_id) { toast.error("Nenhum Governador atribuído em Cargos do Distrito"); return; }
    const { anoLeonistico } = await fetchGovernorSignatureData();
    const m = members.find((x) => x.id === row.assigned_user_id);
    if (!m) { toast.error("Perfil do Governador não encontrado"); return; }
    const { error } = await supabase.from("idll_signers").insert({ edition_id: ed.id, user_id: m.id, display_name: signedName(m), role_label: `Governador do Distrito LC-11\nAL ${anoLeonistico}`, order_index: -1 });
    if (error) { toast.error(error.message); return; }
    onChange();
  };
  const addParticipant = async () => {
    const m = members.find((x) => x.id === pMember);
    if (!m) { toast.error("Escolha um companheiro"); return; }
    if (participants.some((p) => p.user_id === m.id)) { toast.error("Já está na turma"); return; }
    const { error } = await supabase.from("idll_participants").insert({ edition_id: ed.id, user_id: m.id, display_name: signedName(m) });
    if (error) { toast.error(error.message); return; }
    setPMember("");
    onChange();
  };
  const del = async (table: "idll_signers" | "idll_participants" | "idll_editions", id: string, msg: string) => {
    if (!confirm(msg)) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    onChange();
  };
  const select = "h-10 w-full rounded-md border bg-background px-3 text-sm";

  return (
    <Card>
      <CardHeader className="cursor-pointer" onClick={onToggle}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <CardTitle className="truncate text-base">{ed.title}</CardTitle>
          <div className="flex gap-2"><Badge variant="secondary">{participants.length} participantes</Badge><Badge variant={signed === signers.length && signers.length ? "default" : "outline"}>{signed}/{signers.length} assinaturas</Badge></div>
        </div>
      </CardHeader>
      {open && (
        <CardContent className="space-y-5">
          <IdllCertificate name={participants[0]?.display_name ?? "Nome do Participante"} body={ed.body} placeDate={ed.place_date} signers={signers} />

          <div className="space-y-2">
            <h3 className="font-semibold">Signatários</h3>
            {signerPage.pageItems.map((s) => (
              <div key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border p-2 text-sm">
                <div className="min-w-0"><span className="font-medium">{s.display_name}</span> <span className="text-muted-foreground">— {s.role_label.replace("\n", " · ")}</span></div>
                <div className="flex items-center gap-1">{s.signature_data ? <Badge>Assinado</Badge> : <Badge variant="outline">Pendente</Badge>}
                  <Button size="icon" variant="ghost" aria-label="Remover signatário" onClick={() => del("idll_signers", s.id, `Remover ${s.display_name}?`)}><Trash2 className="h-4 w-4" /></Button></div>
              </div>
            ))}
            <PaginationControls
              currentPage={signerPage.currentPage}
              totalPages={signerPage.totalPages}
              shownFrom={signerPage.shownFrom}
              shownTo={signerPage.shownTo}
              total={signerPage.total}
              onPage={signerPage.setPage}
            />
            <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto_auto]">
              <select aria-label="Instrutor" className={select} value={sMember} onChange={(e) => setSMember(e.target.value)}>
                <option value="">Escolha o instrutor...</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
              <Input aria-label="Função no certificado" value={sRole} onChange={(e) => setSRole(e.target.value)} placeholder="Instrutor do IDLL" />
              <Button variant="outline" onClick={() => addSigner(sMember, sRole)}><UserPlus className="h-4 w-4" /> Adicionar instrutor</Button>
              <Button variant="outline" onClick={addGovernor}><Crown className="h-4 w-4" /> Adicionar Governador</Button>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">Participantes</h3>
            <div className="grid gap-2 md:grid-cols-[1fr_auto]">
              <select aria-label="Participante" className={select} value={pMember} onChange={(e) => setPMember(e.target.value)}>
                <option value="">Escolha o participante...</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
              <Button variant="outline" onClick={addParticipant}><UserPlus className="h-4 w-4" /> Adicionar participante</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {participantPage.pageItems.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm">
                  {p.display_name}
                  <button aria-label={`Remover ${p.display_name}`} onClick={() => del("idll_participants", p.id, `Remover ${p.display_name}?`)}><Trash2 className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
            <PaginationControls
              currentPage={participantPage.currentPage}
              totalPages={participantPage.totalPages}
              shownFrom={participantPage.shownFrom}
              shownTo={participantPage.shownTo}
              total={participantPage.total}
              onPage={participantPage.setPage}
            />
          </div>
          <div className="flex justify-end"><Button variant="ghost" className="text-destructive" onClick={() => del("idll_editions", ed.id, "Excluir esta turma e todos os seus certificados?")}><Trash2 className="h-4 w-4" /> Excluir turma</Button></div>
        </CardContent>
      )}
    </Card>
  );
}
