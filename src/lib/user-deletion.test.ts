import { test } from "node:test";
import { strictEqual } from "node:assert";
import { userDeletionError } from "./user-deletion";

const inactive = { viewerIsAdmin: true, viewerId: "admin", targetId: "member", targetIsActive: false, targetIsRejected: false, targetIsSuperAdmin: false };
test("administrador pode excluir usuário desativado", () => {
  strictEqual(userDeletionError(inactive), null);
});
test("moderador e associado não podem excluir usuário desativado", () => {
  strictEqual(userDeletionError({ ...inactive, viewerIsAdmin: false }), "Apenas administradores podem excluir usuários.");
});
test("usuário ativo não pode ser excluído", () => {
  strictEqual(userDeletionError({ ...inactive, targetIsActive: true }), "Só é possível excluir usuários desativados ou rejeitados.");
});
test("administrador não pode excluir a própria conta", () => {
  strictEqual(userDeletionError({ ...inactive, targetId: "admin" }), "Você não pode excluir sua própria conta.");
});
test("Super Administrador não pode ser excluído", () => {
  strictEqual(userDeletionError({ ...inactive, targetIsSuperAdmin: true }), "Um Super Administrador não pode ser excluído.");
});
test("administrador pode excluir cadastro rejeitado, mesmo ativo", () => {
  strictEqual(userDeletionError({ ...inactive, targetIsActive: true, targetIsRejected: true }), null);
});
test("moderador não pode excluir cadastro rejeitado", () => {
  strictEqual(userDeletionError({ ...inactive, targetIsActive: true, targetIsRejected: true, viewerIsAdmin: false }), "Apenas administradores podem excluir usuários.");
});
