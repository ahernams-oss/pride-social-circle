import { test } from "node:test";
import assert from "node:assert/strict";
import { WALL_SLOTS, WALL_MAX_BYTES, wallPhotoPath, wallPhotoError } from "./profile-wall";

test("o mural tem exatamente três posições fixas por usuário", () => {
  assert.deepEqual(WALL_SLOTS.map((slot) => wallPhotoPath("usuario", slot)), ["usuario/1", "usuario/2", "usuario/3"]);
  assert.throws(() => wallPhotoPath("usuario", 4));
  assert.throws(() => wallPhotoPath("usuario", 0));
  assert.throws(() => wallPhotoPath("usuario", 1.5));
});
test("trocar uma foto reutiliza a mesma posição e separa usuários", () => {
  assert.equal(wallPhotoPath("usuario", 2), wallPhotoPath("usuario", 2));
  assert.notEqual(wallPhotoPath("usuario", 2), wallPhotoPath("outro", 2));
});
test("valida o tamanho e o formato antes do envio", () => {
  assert.equal(wallPhotoError({ size: WALL_MAX_BYTES, type: "image/jpeg" }), null);
  assert.equal(wallPhotoError({ size: WALL_MAX_BYTES + 1, type: "image/jpeg" }), "A foto deve ter no máximo 5 MB.");
  assert.equal(wallPhotoError({ size: 100, type: "image/svg+xml" }), "Escolha uma foto JPG, PNG ou WebP.");
});