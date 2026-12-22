import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAccess } from "@/components/RequireAccess";
import { AdminCreateUser } from "@/components/AdminCreateUser";
import { useAuth } from "@/lib/auth-context";
import { LEVEL_LABEL } from "@/lib/permissions";
import { AdminUserLevels } from "@/components/AdminUserLevels";
import { AdminMemberRegistry } from "@/components/AdminMemberRegistry";
import { AdminAccessLevels } from "@/components/AdminAccessLevels";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminInsights } from "@/components/AdminInsights";
import { AdminReportButtons } from "@/components/AdminReportButtons";
import { useAccess } from "@/lib/access-control";
import { formatCpf, type MatchResult } from "@/lib/registry";
import { canBulkApproveRegistration } from "@/lib/registration-review";
import { PaginationControls, PAGE_SIZE } from "@/components/Pagination";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { AlertTriangle, BadgeCheck, ShieldCheck, Trash2, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { adminDeleteInactiveUser } from "@/lib/admin-users.functions";
import { userDeletionError } from "@/lib/user-deletion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/admin")({
  validateSearch: (search: Record<string, unknown>): { page?: number; tab?: string; section?: string } => ({
    ...(typeof search["page"] === "number" && Number.isInteger(search["page"]) ? { page: search["page"] } : {}),
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(typeof search["section"] === "string" ? { section: search["section"] } : {}),
  }),
  component: AdminPage,
  head: () => ({
    meta: [
      { title: "Painel administrativo | Lions Connecta" },
      { name: "description", content: "Gestão de associados, indicadores e presença on-line no Lions Connecta." },
      { property: "og:title", content: "Painel administrativo | Lions Connecta" },
      { property: "og:description", content: "Gestão de associados, indicadores e presença on-line no Lions Connecta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Row = {
  id: string; full_name: string; club_name: string; city: string;
  status: "pending" | "approved" | "rejected"; avatar_url: string | null; created_at: string;
  cpf: string | null; lion_number: string | null; birth_date: string | null; is_active: boolean;
};

function initials(n?: string | null) {
  return (n ?? "L").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

function AdminPage() {
  return (
    <RequireAccess level="moderator">
      <AdminPanel />
    </RequireAccess>
  );
}

function AdminPanel() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { can } = useAccess();
  const [rows, setRows] = useState<Row[]>([]);
  const [checks, setChecks] = useState<Map<string, MatchResult>>(new Map());
  const section = search.section === "cadastros" || search.section === "niveis" || search.section === "permissoes" || search.section === "base" || search.section === "gerencial" ? search.section : "dashboard";
  const tab = search.tab === "approved" || search.tab === "rejected" ? search.tab : "pending";
  const currentPage = Math.max(0, (search.page ?? 1) - 1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const loadVersion = useRef(0);
  const [bulk, setBulk] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const { isAdmin, level, user } = useAuth();
  const [isSuper, setIsSuper] = useState(false);
  useEffect(() => {
    if (!user) return;
    supabase.rpc("is_super_admin", { _user_id: user.id }).then(({ data }) => setIsSuper(!!data));
  }, [user]);

  const sections = useMemo(
    () =>
      ([
        ["dashboard", "Dashboard"],
        ["cadastros", "Cadastros"],
        ...(isAdmin
          ? ([["niveis", "Usuários e níveis"], ["permissoes", "Níveis e permissões"], ["base", "Base de associados"]] as const)
          : ([] as const)),
        ...(isSuper ? ([["gerencial", "Informações gerenciais"]] as const) : ([] as const)),
      ] as ["dashboard" | "cadastros" | "niveis" | "permissoes" | "base" | "gerencial", string][]),
    [isAdmin, isSuper],
  );





  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true);
    const pageRows: Row[] = [];
    let count = 0;
    do {
    const { data, error, count: matchingCount } = await supabase.from("profiles")
        .select("id, full_name, club_name, city, status, avatar_url, created_at, cpf, lion_number, birth_date, is_active", { count: "exact" })
        .eq("status", tab).order("created_at", { ascending: false }).order("id")
        .range(currentPage * PAGE_SIZE + pageRows.length, (currentPage + 1) * PAGE_SIZE - 1);
    if (version !== loadVersion.current) return;
    if (error) { setLoading(false); toast.error("Não foi possível carregar os cadastros"); return; }
    count = matchingCount ?? 0;
    pageRows.push(...(data ?? []) as Row[]);
    if (!data?.length) break;
    } while (pageRows.length < PAGE_SIZE && currentPage * PAGE_SIZE + pageRows.length < count);
    setTotal(count);
    const lastPage = Math.max(0, Math.ceil(count / PAGE_SIZE) - 1);
    if (currentPage > lastPage) {
      await navigate({ search: (prev) => ({ ...prev, page: lastPage + 1 }), replace: true });
      return;
    }
    const { data: results, error: checkError } = await supabase.rpc("staff_registration_checks", {
      _ids: pageRows.map((r) => r.id),
    });
    if (version !== loadVersion.current) return;
    if (checkError) toast.error("Não foi possível conferir os cadastros com a base oficial");
    setChecks(new Map((results ?? []).map((r) => [r.user_id, {
      matched: r.matched, found: r.found, cpfFound: false,
      lionOk: r.lion_ok, birthOk: r.birth_ok, nameOk: r.name_ok,
    }])));
    setRows(pageRows);
    setLoading(false);
  }, [tab, currentPage, navigate]);

  useEffect(() => { load(); }, [load]);

  const [deleting, setDeleting] = useState<Row | null>(null);
  const deleteFn = useServerFn(adminDeleteInactiveUser);
  const deleteMutation = useMutation({
    mutationFn: deleteFn,
    onSuccess: async () => {
      toast.success("Cadastro excluído definitivamente");
      setDeleting(null);
      await load();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível excluir o cadastro"),
  });

  const setStatus = async (id: string, status: Row["status"]) => {
    const { error } = isAdmin
      ? await supabase.from("profiles").update({ status }).eq("id", id)
      : await supabase.rpc("staff_set_registration_status", { _user_id: id, _status: status });
    if (error) return toast.error(error.message);
    toast.success("Atualizado");
    load();
  };

  const verifiedPending = useMemo(
    () => rows.filter((r) => canBulkApproveRegistration(r.status, checks.get(r.id)?.matched)),
    [rows, checks],
  );

  // Limpa seleções que não são mais verificadas pendentes
  useEffect(() => {
    const valid = new Set(verifiedPending.map((r) => r.id));
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => valid.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [verifiedPending]);

  const selectedVerified = useMemo(
    () => verifiedPending.filter((r) => selected.has(r.id)),
    [verifiedPending, selected],
  );

  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleSelectAll = () => {
    if (selectedVerified.length === verifiedPending.length) setSelected(new Set());
    else setSelected(new Set(verifiedPending.map((r) => r.id)));
  };

  const approveVerified = async () => {
    if (selectedVerified.length === 0) return;
    setBulk(true);
    const reason = `Aprovação em lote — dados conferidos com a base oficial de associados (importação) em ${new Date().toLocaleString("pt-BR")}`;
    let ok = 0;
    const fails: string[] = [];
    for (const r of selectedVerified) {
      const { error } = isAdmin ? await supabase.rpc("admin_set_access_level", {
        _user_id: r.id,
        _level: "approved",
        _reason: reason,
      }) : await supabase.rpc("staff_set_registration_status", { _user_id: r.id, _status: "approved" });
      if (error) fails.push(`${r.full_name}: ${error.message}`);
      else ok++;
    }
    setBulk(false);
    if (ok) toast.success(`${ok} cadastro(s) aprovado(s)${isAdmin ? " com auditoria registrada" : ""}.`);
    if (fails.length) toast.error(`Falhas: ${fails.slice(0, 3).join(" · ")}${fails.length > 3 ? "…" : ""}`);
    load();
  };



  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold">Painel administrativo</h1>
          <Badge variant="outline">{LEVEL_LABEL[level]}</Badge>
        </div>
        {isAdmin && <AdminCreateUser onCreated={load} />}
      </div>

      <div className="flex flex-wrap gap-2 border-b">
        {can("laurear", "view") && <Button asChild variant="ghost"><Link to="/admin/laurear">Laurear companheiros</Link></Button>}
        {sections.map(([k, label]) => (
          <button
            key={k}
            onClick={() => navigate({ search: (prev) => ({ ...prev, section: k, page: 1 }) })}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${section === k ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {section !== "gerencial" && <AdminReportButtons section={section} fullProfiles={isAdmin} />}

      {section === "gerencial" ? (
        isSuper ? <AdminInsights /> : null
      ) : section === "dashboard" ? (
        <AdminDashboard />
      ) : section === "niveis" && isAdmin ? (
        <AdminUserLevels />
      ) : section === "permissoes" && isAdmin ? (
        <AdminAccessLevels />
      ) : section === "base" && isAdmin ? (
        <AdminMemberRegistry />
      ) : (
      <>
      <div className="flex gap-2 border-b">
        {(["pending", "approved", "rejected"] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setSelected(new Set()); navigate({ search: (prev) => ({ ...prev, tab: t, page: 1 }) }); }}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground"}`}
          >
            {t === "pending" ? "Pendentes" : t === "approved" ? "Aprovados" : "Rejeitados"}
          </button>
        ))}
      </div>

      {tab === "pending" && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#39FF14] bg-[#39FF14]/10 p-4">
          <BadgeCheck className="h-5 w-5 text-[#2bb80f]" />
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-semibold">Aprovação em lote de verificados</div>
            <div className="text-muted-foreground">
              {verifiedPending.length === 0
                ? "Nenhum cadastro pendente nesta página confere com a base oficial no momento."
                : `Marque os cadastros verificados desta página que deseja aprovar (${verifiedPending.length} disponível(is), ${selectedVerified.length} selecionado(s)).`}
            </div>
          </div>
          {!loading && verifiedPending.length > 0 && (
            <Button size="sm" variant="outline" onClick={toggleSelectAll}>
              {selectedVerified.length === verifiedPending.length ? "Desmarcar todos" : "Selecionar todos"}
            </Button>
          )}
          <Button
            disabled={loading || bulk || selectedVerified.length === 0}
            onClick={approveVerified}
          >
            <ShieldCheck className="mr-1 h-4 w-4" />
            {bulk ? "Aprovando…" : `Aprovar ${selectedVerified.length} selecionado(s)`}
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">

        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-sm bg-[#39FF14]" /> Dados conferem com a base oficial
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-sm bg-destructive" /> Divergência com a base oficial
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-sm border bg-card" /> Não encontrado na base
        </span>
      </div>

      {loading ? <p className="rounded-xl border bg-card p-12 text-center text-muted-foreground">Carregando cadastros…</p> : rows.length === 0 ? (
        <p className="rounded-xl border bg-card p-12 text-center text-muted-foreground">Nada por aqui.</p>
      ) : (
        rows.map((r) => {
          const m = checks.get(r.id) ?? { matched: false, found: false, lionOk: false, birthOk: false, nameOk: false };
          const cls = m.matched
            ? "border-[#39FF14] bg-[#39FF14]/15 shadow-[0_0_14px_rgba(57,255,20,0.45)]"
            : m.found
              ? "border-destructive/60 bg-destructive/5"
              : "";
          return (
          <div key={r.id} className={`flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4 shadow-sm transition ${cls}`}>
            {r.status === "pending" && m.matched && (
              <label className="flex cursor-pointer items-center" title="Selecionar para aprovação em lote">
                <input
                  type="checkbox"
                  className="h-5 w-5 cursor-pointer accent-[#2bb80f]"
                  checked={selected.has(r.id)}
                  onChange={() => toggleSelect(r.id)}
                />
              </label>
            )}
            <Avatar className="h-12 w-12">
              <AvatarImage src={r.avatar_url ?? undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground">{initials(r.full_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                {r.full_name}
                {m.matched ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#39FF14] px-2 py-0.5 text-[11px] font-bold text-black">
                    <BadgeCheck className="h-3 w-3" /> Verificado
                  </span>
                ) : m.found ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-destructive-foreground">
                    <AlertTriangle className="h-3 w-3" /> Divergente
                  </span>
                ) : (
                  <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
                    Fora da base
                  </span>
                )}
              </div>
              <div className="text-sm text-muted-foreground">{r.club_name || "—"} · {r.city || "—"}</div>
              <div className="text-xs text-muted-foreground">
                CPF {r.cpf ? formatCpf(r.cpf) : "—"} · Lion {r.lion_number || "—"} ·{" "}
                {r.birth_date ? new Date(`${r.birth_date}T12:00:00`).toLocaleDateString("pt-BR") : "—"}
              </div>
              {m.found && !m.matched && (
                <div className="mt-1 text-xs font-medium text-destructive">
                  {[!m.lionOk && "número Lion não confere", !m.birthOk && "data de nascimento não confere", !m.nameOk && "nome diferente"]
                    .filter(Boolean).join(" · ")}
                </div>
              )}
            </div>
            <Badge variant={r.status === "approved" ? "default" : "secondary"}>{r.status}</Badge>
            <div className="flex gap-2">
              {r.status !== "approved" && (
                <Button size="sm" onClick={() => setStatus(r.id, "approved")}>
                  <ShieldCheck className="mr-1 h-4 w-4" /> Aprovar
                </Button>
              )}
              {r.status !== "rejected" && (
                <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "rejected")}>
                  <X className="mr-1 h-4 w-4" /> Rejeitar
                </Button>
              )}
              {r.status === "rejected" && user && userDeletionError({ viewerIsAdmin: isAdmin, viewerId: user.id,
                targetId: r.id, targetIsActive: r.is_active, targetIsRejected: true, targetIsSuperAdmin: false }) === null && (
                <Button size="sm" variant="destructive" onClick={() => setDeleting(r)}>
                  <Trash2 className="mr-1 h-4 w-4" /> Excluir
                </Button>
              )}
            </div>
          </div>
          );
        })
      )}
      {!loading && <PaginationControls currentPage={currentPage} totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
        shownFrom={total === 0 ? 0 : currentPage * PAGE_SIZE + 1}
        shownTo={Math.min(currentPage * PAGE_SIZE + rows.length, total)} total={total}
        onPage={(page) => { setSelected(new Set()); navigate({ search: (prev) => ({ ...prev, page: page + 1 }) }); }} />}
      <p className="rounded-lg bg-muted p-4 text-xs text-muted-foreground">
        {isAdmin ? <>Dica: importe a planilha oficial em <strong>Base de associados</strong> para que os cadastros conferidos
        apareçam destacados em verde.</> : <>Os cadastros são conferidos com a base oficial importada por um administrador.
        Cadastros verificados aparecem destacados em verde.</>}
      </p>
      </>
      )}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && !deleteMutation.isPending && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir cadastro rejeitado</DialogTitle>
            <DialogDescription>
              Excluir definitivamente {deleting?.full_name}? A conta, o perfil e os dados vinculados a ela
              não poderão ser recuperados.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={deleteMutation.isPending} onClick={() => setDeleting(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={deleteMutation.isPending}
              onClick={() => deleting && deleteMutation.mutate({ data: { userId: deleting.id } })}>
              {deleteMutation.isPending ? "Excluindo…" : "Excluir definitivamente"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
