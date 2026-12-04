import { describe, test } from "node:test";
import { strictEqual } from "node:assert";
import { canAcceptLegalDocument, needsLegalAcceptance, type LegalDocument } from "./legal-acceptance";

const document: LegalDocument = {
  version: "1.0", manual_text: "Manual", privacy_url: "https://example.org/privacy",
  privacy_version: "1.0", effective_date: "2026-12-04", enabled: true,
};

describe("aceite no primeiro acesso", () => {
  test("exige o aceite de quem ainda não concordou", () => {
    strictEqual(needsLegalAcceptance(document, null), true);
  });
  test("não pede novamente a mesma versão já aceita", () => {
    strictEqual(needsLegalAcceptance(document, "1.0"), false);
  });
  test("não permite continuar com a caixa desmarcada", () => {
    strictEqual(canAcceptLegalDocument(document, false), false);
    strictEqual(canAcceptLegalDocument(document, true), true);
  });
  test("não permite declarar ciência de uma política ainda não fornecida", () => {
    strictEqual(canAcceptLegalDocument({ ...document, privacy_url: null, privacy_version: null }, true), false);
  });
  test("documento não ativado não bloqueia os usuários", () => {
    strictEqual(needsLegalAcceptance({ ...document, enabled: false }, null), false);
    strictEqual(canAcceptLegalDocument({ ...document, enabled: false }, true), false);
  });
});