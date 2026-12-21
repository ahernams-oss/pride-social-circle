import { test } from "node:test";
import { strictEqual } from "node:assert";
import { canShowProfileDetails } from "./profile-details";

test("exibe detalhes somente quando a consulta autorizada retorna um perfil", () => {
  strictEqual(canShowProfileDetails({ full_name: "Associado" }), true);
});
test("não exibe detalhes quando a consulta nega o acesso, inclusive ao Super Administrador", () => {
  strictEqual(canShowProfileDetails(null), false);
  strictEqual(canShowProfileDetails(undefined), false);
});