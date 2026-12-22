import { describe, test } from "node:test";
import { deepStrictEqual, strictEqual, throws } from "node:assert";
import { matchProfile, parseRegistryRows, prepareRegistryImport, registryEditEntry, type RegistryEntry } from "./registry";

test("correção da base exige nome e aceita documentos opcionais", () => {
  deepStrictEqual(registryEditEntry({ full_name: " Maria ", cpf: "", lion_number: "", birth_date: "" }), { full_name: "Maria", cpf: null, lion_number: null, birth_date: null });
  throws(() => registryEditEntry({ full_name: " ", cpf: null, lion_number: null, birth_date: null }));
});
test("correção normaliza CPF e Lion e rejeita CPF incompleto", () => {
  const entry = { full_name: "Maria", cpf: "123.456.789-01", lion_number: "123-4", birth_date: "1970-02-01" };
  deepStrictEqual(registryEditEntry(entry), { ...entry, cpf: "12345678901", lion_number: "1234" });
  throws(() => registryEditEntry({ ...entry, cpf: "123" }));
});

describe("reimportação sem CPF", () => {
  const entry: RegistryEntry = { full_name: "Maria Souza", cpf: null, lion_number: "1234567", birth_date: null };
  test("reimportar pelo Número Lion mantém um único registro e atualiza o nome", () => {
    const first = prepareRegistryImport([entry], [], () => "member-1");
    const second = prepareRegistryImport([{ ...entry, full_name: "Maria Souza Silva" }], first, () => "duplicate");
    deepStrictEqual(second, [{ ...entry, full_name: "Maria Souza Silva", id: "member-1" }]);
  });
  test("reimportar somente Nome preserva o cadastro existente", () => {
    const first = prepareRegistryImport([{ ...entry, lion_number: null }], [], () => "member-1");
    const second = prepareRegistryImport([{ ...entry, full_name: " MARIA   SOUZA ", lion_number: null }], first, () => "duplicate");
    strictEqual(second.length, 1);
    strictEqual(second[0]?.id, "member-1");
  });
  test("deduplica Número Lion, mas mantém homônimos sem documentos da planilha separados", () => {
    let id = 0;
    const writes = prepareRegistryImport([entry, entry, { ...entry, full_name: "João", lion_number: null }, { ...entry, full_name: "João", lion_number: null }], [], () => String(++id));
    strictEqual(writes.length, 3);
  });
  test("reimportar dois homônimos atualiza os dois cadastros sem criar novos", () => {
    const jose = { ...entry, full_name: "José Silva", lion_number: null };
    const existing = [{ ...jose, id: "a" }, { ...jose, id: "b" }];
    const writes = prepareRegistryImport([jose, jose], existing, () => "novo");
    deepStrictEqual(writes.map((w) => w.id), ["a", "b"]);
  });
  test("colunas ausentes não apagam CPF e nascimento existentes", () => {
    const existing = { ...entry, id: "member-1", cpf: "12345678901", birth_date: "1970-02-01" };
    deepStrictEqual(prepareRegistryImport([entry], [existing], () => "duplicate"), [existing]);
  });
  test("não funde homônimos com números Lion diferentes", () => {
    const writes = prepareRegistryImport([{ ...entry, lion_number: "7654321" }], [{ ...entry, id: "member-1" }], () => "member-2");
    strictEqual(writes[0]?.id, "member-2");
  });
  test("duplicatas antigas na base não bloqueiam a importação", () => {
    const writes = prepareRegistryImport([entry], [{ ...entry, id: "member-1" }, { ...entry, id: "member-2" }], () => "duplicate");
    deepStrictEqual(writes.map((w) => w.id), ["member-1"]);
  });
  test("não associa Número Lion a um CPF conflitante", () => {
    throws(() => prepareRegistryImport([{ ...entry, cpf: "11111111111" }], [{ ...entry, id: "member-1", cpf: "22222222222" }], () => "duplicate"));
  });
});

describe("importação da base de associados", () => {
  test("aceita planilha sem a coluna CPF", () => {
    const { valid, invalid } = parseRegistryRows([{ Nome: "Maria Souza", "Número Lion": "1234567" }]);
    deepStrictEqual(valid, [{ full_name: "Maria Souza", cpf: null, lion_number: "1234567", birth_date: null }]);
    strictEqual(invalid.length, 0);
  });

  test("aceita planilha sem Número Lion e Data de Nascimento", () => {
    const { valid, invalid } = parseRegistryRows([{ Nome: "João Silva", CPF: "123.456.789-01" }]);
    deepStrictEqual(valid, [{ full_name: "João Silva", cpf: "12345678901", lion_number: null, birth_date: null }]);
    strictEqual(invalid.length, 0);
  });

  test("aceita registro somente com Nome, mas continua exigindo o Nome", () => {
    const result = parseRegistryRows([{ Nome: "Associado Sem Documentos" }, { CPF: "12345678901" }]);
    deepStrictEqual(result.valid, [{ full_name: "Associado Sem Documentos", cpf: null, lion_number: null, birth_date: null }]);
    deepStrictEqual(result.invalid, [{ line: 3, reason: "Nome ausente" }]);
  });

  test("rejeita CPF preenchido com tamanho inválido", () => {
    const result = parseRegistryRows([{ Nome: "Maria", CPF: "123" }]);
    strictEqual(result.valid.length, 0);
    deepStrictEqual(result.invalid, [{ line: 2, reason: "CPF inválido" }]);
  });

  test("não descarta registros sem CPF ao remover duplicados", () => {
    const { valid } = parseRegistryRows([{ Nome: "Maria" }, { Nome: "João" }]);
    strictEqual(valid.length, 2);
  });
});

describe("conferência com dados parciais", () => {
  const entry: RegistryEntry = { full_name: "Maria Souza", cpf: null, lion_number: "1234567", birth_date: null };
  const registry = new Map([["lion:1234567", entry]]);

  test("localiza pelo Número Lion quando o registro não tem CPF", () => {
    const result = matchProfile({ full_name: "Maria Souza", cpf: "12345678901", lion_number: "1234567" }, registry);
    strictEqual(result.matched, true);
    strictEqual(result.found, true);
    strictEqual(result.cpfFound, false);
  });

  test("não trata uma coluna ausente na planilha como divergência", () => {
    const cpfOnly = new Map([["cpf:12345678901", { ...entry, cpf: "12345678901", lion_number: null }]]);
    const result = matchProfile({ full_name: "Maria Souza", cpf: "12345678901", lion_number: "9999999" }, cpfOnly);
    strictEqual(result.matched, true);
    strictEqual(result.lionOk, true);
  });
});
