import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { clubBreakdown, memberSummary, monthlySignups, pct } from "./member-summary";

export type AdminReportSection = "dashboard" | "cadastros" | "niveis" | "permissoes" | "base" | "laurear";
export type ReportSheet = { name: string; columns: string[]; rows: (string | number)[][] };
export type Report = { title: string; sheets: ReportSheet[] };

const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleString("pt-BR") : "");
const fmtDay = (d?: string | null) => (d ? new Date(d + (d.length === 10 ? "T12:00:00" : "")).toLocaleDateString("pt-BR") : "");
const STATUS: Record<string, string> = { pending: "Pendente", approved: "Aprovado", rejected: "Rejeitado" };

const SITUACAO = (p: { is_active: boolean }) => (p.is_active ? "Ativo" : "Desativado");

/** Lê todos os cadastros (aprovados, pendentes, rejeitados e desativados), página a página. */
async function profiles() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("profiles")
      .select("id, full_name, club_name, city, estado, email, phone, status, is_active, access_level, created_at, cpf, lion_number, birth_date")
      .order("full_name").order("id").range(from, from + 999);
    if (error) throw new Error("Não foi possível ler os cadastros.");
    all.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return all;
}

async function levelLabels() {
  const { data } = await supabase.from("access_levels").select("key, label");
  const m = new Map((data ?? []).map((l) => [l.key, l.label]));
  return (p: { access_level: string | null; status: string }) => {
    const key = p.access_level ?? (p.status === "approved" ? "approved" : "user");
    return m.get(key) ?? key;
  };
}

type P = Awaited<ReturnType<typeof profiles>>[number];
const MEMBER_COLUMNS = ["Nome", "Clube", "Cidade", "Estado", "E-mail", "Telefone", "Status", "Conta", "Cadastro em"];
const memberRow = (p: P) => [p.full_name, p.club_name, p.city, p.estado, p.email ?? "", p.phone ?? "",
  STATUS[p.status] ?? p.status, SITUACAO(p), fmtDate(p.created_at)];
const memberSheet = (name: string, list: P[]): ReportSheet => ({ name: `${name} (${list.length})`, columns: MEMBER_COLUMNS, rows: list.map(memberRow) });

const COUNTS = [
  ["Publicações", "posts"], ["Comentários", "post_comments"], ["Reações", "post_likes"],
  ["Eventos", "events"], ["Enquetes", "polls"], ["Missões (LionsPass)", "missions"],
  ["Documentos", "documents"], ["Clubes", "clubs"], ["Eleições oficiais", "vf_eleicoes"],
  ["Homenagens no Memorial", "memorial_tributes"], ["Láureas concedidas", "member_lions_awards"],
  ["Registros na base oficial", "member_registry"],
] as const;

export async function buildAdminReport(section: AdminReportSection): Promise<Report> {
  if (section === "dashboard") {
    const [ps, levelOf, ...counts] = await Promise.all([
      profiles(), levelLabels(),
      ...COUNTS.map(([, t]) => supabase.from(t).select("*", { count: "exact", head: true })),
    ]);
    const s = memberSummary(ps);
    const levels = new Map<string, number>();
    ps.forEach((p) => levels.set(levelOf(p), (levels.get(levelOf(p)) ?? 0) + 1));
    const byStatus = (st: string) => ps.filter((p) => p.status === st);
    return {
      title: "Relatório executivo",
      sheets: [
        { name: "Resumo", columns: ["Indicador", "Total"], rows: [
          ["Associados cadastrados", s.total], ["Aprovados", s.approved], ["Pendentes", s.pending],
          ["Rejeitados", s.rejected], ["Contas desativadas", s.inactive],
          ["Novos cadastros (30 dias)", s.last30],
          ["Taxa de aprovação (analisados)", s.approvalRate], ["Taxa de rejeição (analisados)", s.rejectionRate],
          ...COUNTS.map(([label], i) => [label, counts[i]?.count ?? 0] as [string, number]),
        ] },
        { name: "Por situação", columns: ["Situação", "Total", "%"], rows: [
          ["Aprovados", s.approved, pct(s.approved, s.total)], ["Pendentes", s.pending, pct(s.pending, s.total)],
          ["Rejeitados", s.rejected, pct(s.rejected, s.total)], ["Contas desativadas", s.inactive, pct(s.inactive, s.total)],
        ] },
        { name: "Por clube", columns: ["Clube", "Total", "Aprovados", "Pendentes", "Rejeitados", "Desativados", "% do total"],
          rows: clubBreakdown(ps).map((c) => [c.club, c.total, c.approved, c.pending, c.rejected, c.inactive, pct(c.total, s.total)]) },
        { name: "Por nível", columns: ["Nível", "Usuários", "%"],
          rows: [...levels].sort((a, b) => b[1] - a[1]).map(([l, n]) => [l, n, pct(n, s.total)]) },
        { name: "Cadastros por mês", columns: ["Mês", "Total", "Aprovados", "Pendentes", "Rejeitados"],
          rows: monthlySignups(ps, 12).map((m) => [m.label, m.total, m.approved, m.pending, m.rejected]) },
        memberSheet("Pendentes", byStatus("pending")),
        memberSheet("Rejeitados", byStatus("rejected")),
        memberSheet("Desativados", ps.filter((p) => !p.is_active)),
      ],
    };
  }
  if (section === "cadastros") {
    const ps = await profiles();
    const byStatus = (st: string) => ps.filter((p) => p.status === st);
    return { title: "Cadastros", sheets: [
      memberSheet("Todos", ps), memberSheet("Pendentes", byStatus("pending")),
      memberSheet("Aprovados", byStatus("approved")), memberSheet("Rejeitados", byStatus("rejected")),
    ] };
  }
  if (section === "niveis") {
    const [ps, levelOf] = await Promise.all([profiles(), levelLabels()]);
    const { data: audit } = await supabase.from("access_level_audit").select("*").order("created_at", { ascending: false });
    const name = new Map(ps.map((p) => [p.id, p.full_name]));
    return { title: "Usuários e níveis", sheets: [
      { name: "Usuários", columns: ["Nome", "Clube", "Cidade", "Nível", "Status", "Conta"],
        rows: ps.map((p) => [p.full_name, p.club_name, p.city, levelOf(p), STATUS[p.status] ?? p.status, SITUACAO(p)]) },
      { name: "Auditoria", columns: ["Usuário", "De", "Para", "Por", "Motivo", "Data"],
        rows: (audit ?? []).map((a) => [name.get(a.target_user_id) ?? "", a.old_level, a.new_level, name.get(a.changed_by ?? "") ?? "", a.reason ?? "", fmtDate(a.created_at)]) },
    ] };
  }
  if (section === "permissoes") {
    const [{ data: lv }, { data: perms }] = await Promise.all([
      supabase.from("access_levels").select("*").order("rank"),
      supabase.from("access_level_permissions").select("*").order("level_key"),
    ]);
    const label = new Map((lv ?? []).map((l) => [l.key, l.label]));
    const yn = (b: boolean) => (b ? "Sim" : "Não");
    return { title: "Níveis e permissões", sheets: [
      { name: "Níveis", columns: ["Nível", "Base", "Descrição"], rows: (lv ?? []).map((l) => [l.label, l.base_level, l.description]) },
      { name: "Permissões", columns: ["Nível", "Menu", "Ver", "Criar", "Editar", "Excluir", "Aprovar"],
        rows: (perms ?? []).map((p) => [label.get(p.level_key) ?? p.level_key, p.menu_key, yn(p.can_view), yn(p.can_create), yn(p.can_edit), yn(p.can_delete), yn(p.can_approve)]) },
    ] };
  }
  if (section === "base") {
    const { data } = await supabase.from("member_registry").select("*").order("full_name");
    return { title: "Base de associados", sheets: [{ name: "Base", columns: ["Nome", "CPF", "Número Lion", "Nascimento"],
      rows: (data ?? []).map((r) => [r.full_name, r.cpf ?? "", r.lion_number ?? "", fmtDay(r.birth_date)]) }] };
  }
  const [{ data }, ps] = await Promise.all([
    supabase.from("member_lions_awards").select("*").order("awarded_on", { ascending: false }), profiles(),
  ]);
  const name = new Map(ps.map((p) => [p.id, p.full_name]));
  const CAT: Record<string, string> = { curso: "Curso", certificado: "Certificado", titulo: "Título do Lions" };
  return { title: "Laurear companheiros", sheets: [{ name: "Concessões",
    columns: ["Companheiro", "Categoria", "Título", "Instituição", "Data", "Concedido por"],
    rows: (data ?? []).map((a) => [name.get(a.user_id) ?? "", CAT[a.category] ?? a.category, a.title, a.institution, fmtDay(a.awarded_on), name.get(a.granted_by) ?? ""]) }] };
}

/** Lê todas as linhas de uma consulta, de 1000 em 1000, para não cortar o relatório. */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error("Não foi possível ler os dados dos perfis.");
    all.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return all;
}

const yesNo = (b: boolean) => (b ? "Sim" : "Não");

/** Relatório exclusivo de administradores com todos os dados do perfil de cada usuário. */
export async function buildFullProfilesReport(): Promise<Report> {
  const [ps, levelOf, educations, history, awards] = await Promise.all([
    readAll((a, b) => supabase.from("profiles").select("*").order("full_name").order("id").range(a, b)),
    levelLabels(),
    readAll((a, b) => supabase.from("profile_educations").select("*").order("user_id").order("id").range(a, b)),
    readAll((a, b) => supabase.from("user_role_history").select("*").order("user_id").order("start_date", { ascending: false }).order("id").range(a, b)),
    readAll((a, b) => supabase.from("member_lions_awards").select("*").order("user_id").order("awarded_on", { ascending: false }).order("id").range(a, b)),
  ]);
  const name = new Map(ps.map((p) => [p.id, p.full_name]));
  return { title: "Perfis completos", sheets: [
    { name: `Perfis (${ps.length})`,
      columns: ["Nome", "Título Leonístico", "Clube", "Cidade", "Cargo no clube", "Cargo no Distrito", "Telefone celular", "E-mail",
        "Data de nascimento", "CPF", "Número Lion", "CEP", "Logradouro", "Número", "Complemento", "Bairro", "Estado (UF)", "Bio",
        "Status", "Conta", "Nível de acesso", "Cadastro concluído", "Cadastro em", "Atualizado em"],
      rows: ps.map((p) => [p.full_name, p.lions_title ?? "", p.club_name, p.city, p.role_in_club, p.role_in_district, p.phone ?? "", p.email ?? "",
        fmtDay(p.birth_date), p.cpf, p.lion_number, p.cep, p.logradouro, p.numero, p.complemento, p.bairro, p.estado, p.bio,
        STATUS[p.status] ?? p.status, SITUACAO(p), levelOf(p), yesNo(p.onboarding_done), fmtDate(p.created_at), fmtDate(p.updated_at)]) },
    { name: `Formação (${educations.length})`, columns: ["Usuário", "Instituição", "Curso", "Nível", "Início", "Conclusão"],
      rows: educations.map((e) => [name.get(e.user_id) ?? "", e.institution, e.course, e.level, e.year_start ?? "", e.year_end ?? ""]) },
    { name: `Histórico de cargos (${history.length})`, columns: ["Usuário", "Âmbito", "Cargo", "Início", "Término"],
      rows: history.map((h) => [name.get(h.user_id) ?? "", h.scope === "district" ? "Distrito" : "Clube", h.role_name, fmtDay(h.start_date), fmtDay(h.end_date)]) },
    { name: `Láureas (${awards.length})`, columns: ["Usuário", "Categoria", "Título", "Instituição", "Data", "Descrição"],
      rows: awards.map((a) => [name.get(a.user_id) ?? "", a.category, a.title, a.institution, fmtDay(a.awarded_on), a.description]) },
  ] };
}

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
const stamp = () => new Date().toISOString().slice(0, 10);

export function exportReportExcel(r: Report) {
  const wb = XLSX.utils.book_new();
  r.sheets.forEach((s) => {
    const ws = XLSX.utils.aoa_to_sheet([s.columns, ...s.rows]);
    ws["!cols"] = s.columns.map((c, i) => ({ wch: Math.min(50, Math.max(c.length, ...s.rows.map((row) => String(row[i] ?? "").length)) + 2) }));
    XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  });
  XLSX.writeFile(wb, `${slug(r.title)}-${stamp()}.xlsx`);
}

export async function exportReportPdf(r: Report) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(16); doc.text(`Lions Connecta — ${r.title}`, 14, 16);
  doc.setFontSize(9); doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, 22);
  let y = 28;
  r.sheets.forEach((s) => {
    if (y > 180) { doc.addPage(); y = 16; }
    doc.setFontSize(12); doc.text(s.name, 14, y);
    autoTable(doc, { startY: y + 3, head: [s.columns], body: s.rows.map((row) => row.map(String)),
      styles: { fontSize: 8 }, headStyles: { fillColor: [16, 42, 107] } });
    y = (doc as any).lastAutoTable.finalY + 10;
  });
  doc.save(`${slug(r.title)}-${stamp()}.pdf`);
}
