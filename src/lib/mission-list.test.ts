import { test } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert";
import { missionListPage } from "./mission-list";

test("LionsPass mostra no máximo dez registros por página sem perder a ordem", () => {
  const items = Array.from({ length: 25 }, (_, i) => ({ title: `Missão ${i + 1}`, description: null }));
  strictEqual(missionListPage(items, "", 1).pageItems.length, 10);
  strictEqual(missionListPage(items, "", 2).pageItems.length, 10);
  deepStrictEqual(missionListPage(items, "", 3).pageItems, items.slice(20));
  strictEqual(missionListPage(items, "", 99).currentPage, 2);
});

test("busca encontra título ou descrição sem distinguir acentos e maiúsculas", () => {
  const items = [{ title: "Doação de alimentos", description: "Apoio às famílias" }, { title: "Indicar membro", description: null }];
  strictEqual(missionListPage(items, "DOACAO", 1).total, 1);
  strictEqual(missionListPage(items, "familias apoio", 1).total, 1);
  strictEqual(missionListPage(items, "inexistente", 1).total, 0);
});