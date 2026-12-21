export function normalizeMemberSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}

export function matchesMemberSearch(name: string | null, club: string | null, query: string): boolean {
  const text = normalizeMemberSearch(`${name ?? ""} ${club ?? ""}`);
  return normalizeMemberSearch(query).split(/\s+/).every((term) => text.includes(term));
}

export function canListDistrictMember(member: { status: string; is_active: boolean }): boolean {
  return member.status !== "rejected" && member.is_active;
}