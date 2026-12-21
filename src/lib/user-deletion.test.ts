import { test } from "node:test";
import { strictEqual } from "node:assert";
import { userDeletionError } from "./user-deletion";

const inactive = { viewerIsAdmin: true, viewerId: "admin", targetId: "member", targetIsActive: false, targetIsSuperAdmin: false };
test("administrador pode excluir usuário desativado", () => {
  strictEqual(userDeletionError(inactive), null);
});
test("moderador e associado não podem excluir usuário desativado", () => {
  strictEqual(userDeletionError({ ...inactive, viewerIsAdmin: false }), "Apenas administradores podem excluir usuários.");
});
test("usuário ativo não pode ser excluído", () => {
  strictEqual(userDeletionError({ ...inactive, targetIsActive: true }), "Desative o usuário antes de excluí-lo.");
});
test("administrador não pode excluir a própria conta", () => {
  strictEqual(userDeletionError({ ...inactive, targetId: "admin" }), "Você não pode excluir sua própria conta.");
});
test("Super Administrador não pode ser excluído", () => {
  strictEqual(userDeletionError({ ...inactive, targetIsSuperAdmin: true }), "Um Super Administrador não pode ser excluído.");
});