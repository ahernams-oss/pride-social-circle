import { describe, test } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { matchProfile, parseRegistryRows, type RegistryEntry } from "./registry";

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
