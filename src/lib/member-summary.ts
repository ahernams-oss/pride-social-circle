export type MemberRow = { status: string; is_active: boolean; club_name: string | null; created_at: string };

const pct = (n: number, total: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : "0%");

/** Índices de cadastro: rejeitados e desativados entram no total e têm contagem própria. */
export function memberSummary(rows: MemberRow[], now = Date.now()) {
  const total = rows.length;
  const by = (s: string) => rows.filter((r) => r.status === s).length;
  const approved = by("approved"), pending = by("pending"), rejected = by("rejected");
  const inactive = rows.filter((r) => !r.is_active).length;
  const last30 = rows.filter((r) => now - new Date(r.created_at).getTime() < 30 * 864e5).length;
  const decided = approved + rejected;
  return { total, approved, pending, rejected, inactive, last30,
    approvalRate: pct(approved, decided), rejectionRate: pct(rejected, decided) };
}

export function clubBreakdown(rows: MemberRow[]) {
  const m = new Map<string, { club: string; total: number; approved: number; pending: number; rejected: number; inactive: number }>();
  for (const r of rows) {
    const club = (r.club_name ?? "").trim() || "Sem clube";
    const c = m.get(club) ?? { club, total: 0, approved: 0, pending: 0, rejected: 0, inactive: 0 };
    c.total++;
    if (r.status === "approved") c.approved++;
    else if (r.status === "pending") c.pending++;
    else if (r.status === "rejected") c.rejected++;
    if (!r.is_active) c.inactive++;
    m.set(club, c);
  }
  return [...m.values()].sort((a, b) => b.total - a.total || a.club.localeCompare(b.club));
}

export function monthlySignups(rows: MemberRow[], months: number, now = new Date()) {
  const out = Array.from({ length: months }, (_, k) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - k), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }),
      total: 0, approved: 0, pending: 0, rejected: 0 };
  });
  const idx = new Map(out.map((m) => [m.key, m]));
  for (const r of rows) {
    const d = new Date(r.created_at);
    const m = idx.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (!m) continue;
    m.total++;
    if (r.status === "approved") m.approved++;
    else if (r.status === "pending") m.pending++;
    else if (r.status === "rejected") m.rejected++;
  }
  return out;
}

export { pct };
