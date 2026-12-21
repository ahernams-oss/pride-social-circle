import { test } from "node:test";
import { strictEqual } from "node:assert";
import { canListDistrictMember, matchesMemberSearch } from "./member-search";

test("busca associados por parte do nome sem distinguir acentos e maiúsculas", () => {
  strictEqual(matchesMemberSearch("André Luís Périssé", "Itaperuna", "ANDRE perisse"), true);
  strictEqual(matchesMemberSearch("André Luís Périssé", "Itaperuna", "Anselmo"), false);
});

test("busca combina nome e clube em qualquer ordem", () => {
  strictEqual(matchesMemberSearch("Anselmo Hernams", "Lions Niterói Fonseca", "  fonseca   anselmo  "), true);
  strictEqual(matchesMemberSearch("Anselmo Hernams", "Lions Niterói Fonseca", "Anselmo Itaperuna"), false);
  strictEqual(matchesMemberSearch(null, null, ""), true);
});

test("a seleção de cargos nunca mostra cadastros rejeitados", () => {
  strictEqual(canListDistrictMember({ status: "rejected", is_active: true }), false);
  strictEqual(canListDistrictMember({ status: "approved", is_active: true }), true);
});

test("a seleção de cargos não mostra contas desativadas ou removidas da lista ativa", () => {
  strictEqual(canListDistrictMember({ status: "approved", is_active: false }), false);
  strictEqual(canListDistrictMember({ status: "rejected", is_active: false }), false);
  strictEqual(canListDistrictMember({ status: "pending", is_active: true }), true);
});