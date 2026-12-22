export type RegistryEntry = {
  full_name: string;
  cpf: string | null;
  lion_number: string | null;
  birth_date: string | null;
};

export const onlyDigits = (v: unknown) => String(v ?? "").replace(/\D/g, "");

export function registryEditEntry(entry: RegistryEntry): RegistryEntry {
  const full_name = entry.full_name.trim();
  const cpf = onlyDigits(entry.cpf);
  const lion_number = onlyDigits(entry.lion_number);
  if (!full_name) throw new Error("Informe o nome completo.");
  if (cpf && cpf.length !== 11) throw new Error("O CPF deve ter 11 dígitos ou ficar vazio.");
  return { full_name, cpf: cpf || null, lion_number: lion_number || null, birth_date: entry.birth_date || null };
}

type StoredRegistryEntry = RegistryEntry & { id: string };
const normalizedName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/** Reconcile the whole file before writing, including repeats within the file. */
export function prepareRegistryImport(
  incoming: RegistryEntry[],
  existing: StoredRegistryEntry[],
  createId: () => string,
) {
  // Each stored record is claimed by at most one sheet row per import, so homonyms
  // stay separate and pre-existing duplicates never block the whole file.
  const records = new Map(existing.map((entry) => [entry.id, entry]));
  const existingIds = new Set(existing.map((entry) => entry.id));
  const claimed = new Set<string>();
  const writes = new Map<string, StoredRegistryEntry>();
  for (const entry of incoming) {
    const all = [...records.values()];
    const free = (rows: StoredRegistryEntry[]) => rows.filter((row) => !existingIds.has(row.id) || !claimed.has(row.id));
    let matches = entry.cpf ? all.filter((row) => row.cpf === entry.cpf) : [];
    if (!matches.length && entry.lion_number) {
      const byLion = all.filter((row) => row.lion_number === entry.lion_number);
      matches = free(byLion).length ? free(byLion) : byLion;
    }
    if (!matches.length) {
      matches = all.filter((row) =>
        existingIds.has(row.id) && !claimed.has(row.id) &&
        normalizedName(row.full_name) === normalizedName(entry.full_name) &&
        (!entry.cpf && !entry.lion_number || !row.cpf && !row.lion_number) &&
        (!entry.birth_date || !row.birth_date || entry.birth_date === row.birth_date),
      );
    }
    const previous = matches[0];
    if (previous?.cpf && entry.cpf && previous.cpf !== entry.cpf) {
      throw new Error(`Número Lion associado a outro CPF: ${entry.full_name}. Revise a planilha.`);
    }
    const merged: StoredRegistryEntry = {
      id: previous?.id ?? createId(),
      full_name: entry.full_name,
      cpf: entry.cpf ?? previous?.cpf ?? null,
      lion_number: entry.lion_number ?? previous?.lion_number ?? null,
      birth_date: entry.birth_date ?? previous?.birth_date ?? null,
    };
    records.set(merged.id, merged);
    claimed.add(merged.id);
    writes.set(merged.id, merged);
  }
  return [...writes.values()];
}

export function formatCpf(v?: string | null) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}

/** Converte valores de planilha (texto ou serial do Excel) em YYYY-MM-DD. */
export function toISODate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") {
    const ms = Math.round((value - 25569) * 86400 * 1000);
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const s = String(value).trim();
  const br = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (br) return `${br[3]}-${br[2]!.padStart(2, "0")}-${br[1]!.padStart(2, "0")}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0]!;
  return null;
}

const NAME_KEYS = ["nome", "nome completo", "full_name", "name", "associado"];
const CPF_KEYS = ["cpf", "documento", "cpf/cnpj"];
const LION_KEYS = ["numero lion", "número lion", "n lion", "nº lion", "lion", "lion_number", "matricula", "matrícula", "member id", "id lion"];
const BIRTH_KEYS = ["data de nascimento", "data nascimento", "nascimento", "birth_date", "data_nascimento", "dt nascimento"];

function pick(row: Record<string, unknown>, keys: string[]) {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  for (const [k, v] of Object.entries(row)) {
    if (keys.includes(norm(k))) return v;
  }
  return undefined;
}

export function parseRegistryRows(rows: Record<string, unknown>[]) {
  const valid: RegistryEntry[] = [];
  const invalid: { line: number; reason: string }[] = [];

  rows.forEach((row, i) => {
    const full_name = String(pick(row, NAME_KEYS) ?? "").trim();
    const cpfDigits = onlyDigits(pick(row, CPF_KEYS));
    const lionDigits = onlyDigits(pick(row, LION_KEYS));
    const birth_date = toISODate(pick(row, BIRTH_KEYS));

    if (!full_name) return invalid.push({ line: i + 2, reason: "Nome ausente" });
    if (cpfDigits && cpfDigits.length !== 11) return invalid.push({ line: i + 2, reason: "CPF inválido" });

    valid.push({
      full_name,
      cpf: cpfDigits || null,
      lion_number: lionDigits || null,
      birth_date,
    });
  });

  // CPFs duplicados são atualizados; registros sem CPF seguem para a reconciliação em prepareRegistryImport.
  const byCpf = new Map<string, RegistryEntry>();
  const withoutCpf: RegistryEntry[] = [];
  valid.forEach((v) => {
    if (v.cpf) byCpf.set(v.cpf, v);
    else withoutCpf.push(v);
  });

  return { valid: [...byCpf.values(), ...withoutCpf], invalid };
}

export type MatchResult = {
  matched: boolean;
  found: boolean;
  cpfFound: boolean;
  lionOk: boolean;
  birthOk: boolean;
  nameOk: boolean;
};

export function matchProfile(
  profile: { full_name: string; cpf?: string | null; lion_number?: string | null; birth_date?: string | null },
  registry: Map<string, RegistryEntry>,
): MatchResult {
  const cpf = onlyDigits(profile.cpf);
  const lion = onlyDigits(profile.lion_number);
  const byCpf = cpf ? registry.get(`cpf:${cpf}`) : undefined;
  const entry = byCpf ?? (lion ? registry.get(`lion:${lion}`) : undefined);
  if (!entry) return { matched: false, found: false, cpfFound: false, lionOk: false, birthOk: false, nameOk: false };

  const lionOk = !entry.lion_number || !lion || entry.lion_number === lion;
  const birthOk = !entry.birth_date || !profile.birth_date || entry.birth_date === profile.birth_date;
  const nameOk = entry.full_name.trim().toLowerCase() === (profile.full_name ?? "").trim().toLowerCase();

  return { matched: lionOk && birthOk, found: true, cpfFound: !!byCpf, lionOk, birthOk, nameOk };
}
