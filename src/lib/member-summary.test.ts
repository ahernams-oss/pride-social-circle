import { test } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { clubBreakdown, memberSummary } from "./member-summary";

const now = new Date("2026-12-21T12:00:00Z").getTime();
const row = (status: string, is_active = true, club_name = "Lions A") =>
  ({ status, is_active, club_name, created_at: "2026-12-01T12:00:00Z" });
const rows = [row("approved"), row("approved"), row("approved"), row("pending"), row("rejected"), row("rejected", false, "")];

test("índices contam os rejeitados e os incluem no total", () => {
  const s = memberSummary(rows, now);
  strictEqual(s.total, 6);
  strictEqual(s.rejected, 2);
  strictEqual(s.approved, 3);
  strictEqual(s.pending, 1);
  strictEqual(s.inactive, 1);
  strictEqual(s.rejectionRate, "40.0%");
});
test("relatório por clube traz os rejeitados", () => {
  deepStrictEqual(clubBreakdown(rows), [
    { club: "Lions A", total: 5, approved: 3, pending: 1, rejected: 1, inactive: 0 },
    { club: "Sem clube", total: 1, approved: 0, pending: 0, rejected: 1, inactive: 1 },
  ]);
});
