import { test } from "node:test";
import { strictEqual } from "node:assert";
import { matchesMemberSearch } from "./member-search";

test("busca associados por parte do nome sem distinguir acentos e maiúsculas", () => {
  strictEqual(matchesMemberSearch("André Luís Périssé", "Itaperuna", "ANDRE perisse"), true);
  strictEqual(matchesMemberSearch("André Luís Périssé", "Itaperuna", "Anselmo"), false);
});

test("busca combina nome e clube em qualquer ordem", () => {
  strictEqual(matchesMemberSearch("Anselmo Hernams", "Lions Niterói Fonseca", "  fonseca   anselmo  "), true);
  strictEqual(matchesMemberSearch("Anselmo Hernams", "Lions Niterói Fonseca", "Anselmo Itaperuna"), false);
  strictEqual(matchesMemberSearch(null, null, ""), true);
});